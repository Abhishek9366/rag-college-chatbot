import { createClient } from "@supabase/supabase-js";
import { Pinecone } from "@pinecone-database/pinecone";
import { appConfig } from "@/lib/config";
import { CollegeDocument, DocumentChunk } from "@/types";
import { cosineSimilarity } from "./embeddings";

// In-Memory / File-persisted local store cache for development / fallback
const localDocumentStore: Map<string, CollegeDocument> = new Map();
const localChunkStore: Map<string, DocumentChunk[]> = new Map();

/**
 * Supabase Client Initializer
 */
function getSupabaseClient() {
  if (!appConfig.vectorDb.supabaseUrl || !appConfig.vectorDb.supabaseServiceKey) {
    return null;
  }
  return createClient(
    appConfig.vectorDb.supabaseUrl,
    appConfig.vectorDb.supabaseServiceKey,
    { auth: { persistSession: false } }
  );
}

/**
 * Pinecone Client Initializer
 */
function getPineconeIndex() {
  if (!appConfig.vectorDb.pineconeApiKey) {
    return null;
  }
  const pc = new Pinecone({ apiKey: appConfig.vectorDb.pineconeApiKey });
  return pc.index(appConfig.vectorDb.pineconeIndex);
}

export const vectorStore = {
  /**
   * Save document metadata
   */
  async saveDocumentMetadata(doc: CollegeDocument): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("documents").upsert({
        id: doc.id,
        title: doc.title,
        filename: doc.filename,
        file_type: doc.fileType,
        file_size: doc.fileSize,
        total_chunks: doc.totalChunks,
        uploaded_at: doc.uploadedAt,
        uploaded_by: doc.uploadedBy || "admin",
        status: doc.status,
      });
      if (error) throw new Error(`Supabase saveDocument error: ${error.message}`);
    } else {
      // Local store fallback
      localDocumentStore.set(doc.id, doc);
    }
  },

  /**
   * Insert chunks with embeddings into Vector DB
   */
  async insertChunks(chunks: DocumentChunk[]): Promise<void> {
    if (chunks.length === 0) return;
    const documentId = chunks[0].documentId;

    const supabase = getSupabaseClient();
    if (supabase) {
      const records = chunks.map((chunk) => ({
        document_id: chunk.documentId,
        content: chunk.content,
        page_number: chunk.pageNumber || 1,
        metadata: chunk.metadata,
        embedding: chunk.embedding,
      }));

      const { error } = await supabase.from("document_chunks").insert(records);
      if (error) throw new Error(`Supabase insertChunks error: ${error.message}`);
      return;
    }

    const pineconeIndex = getPineconeIndex();
    if (pineconeIndex) {
      const vectors = chunks.map((chunk, index) => ({
        id: `${chunk.documentId}-chunk-${index}`,
        values: chunk.embedding || [],
        metadata: {
          documentId: chunk.documentId,
          content: chunk.content,
          pageNumber: chunk.pageNumber || 1,
          filename: chunk.metadata.filename,
          uploadDate: chunk.metadata.uploadDate,
        },
      }));
      await pineconeIndex.upsert(vectors);
      return;
    }

    // Local fallback store
    localChunkStore.set(documentId, chunks);
  },

  /**
   * Similarity search top-K matching chunks
   */
  async searchSimilarChunks(
    queryEmbedding: number[],
    topK = 4,
    threshold = 0.55
  ): Promise<DocumentChunk[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      // Calls match_chunks stored procedure in PostgreSQL with pgvector
      const { data, error } = await supabase.rpc("match_chunks", {
        query_embedding: queryEmbedding,
        match_threshold: threshold,
        match_count: topK,
      });

      if (error) {
        console.warn("Supabase RPC match_chunks failed, fallback to local match:", error.message);
      } else if (data && data.length > 0) {
        return data.map((row: any) => ({
          documentId: row.document_id,
          content: row.content,
          pageNumber: row.page_number,
          similarity: row.similarity,
          metadata: {
            filename: row.metadata?.filename || "College Document",
            pageNumber: row.page_number,
            chunkIndex: row.metadata?.chunkIndex || 0,
            totalChunks: row.metadata?.totalChunks || 0,
            uploadDate: row.metadata?.uploadDate || "",
            fileType: row.metadata?.fileType || "pdf",
          },
        }));
      }
    }

    const pineconeIndex = getPineconeIndex();
    if (pineconeIndex) {
      const queryResponse = await pineconeIndex.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true,
      });

      return (queryResponse.matches || [])
        .filter((match) => (match.score || 0) >= threshold)
        .map((match) => {
          const meta = (match.metadata || {}) as any;
          return {
            documentId: meta.documentId,
            content: meta.content,
            pageNumber: meta.pageNumber,
            similarity: match.score,
            metadata: {
              filename: meta.filename,
              pageNumber: meta.pageNumber,
              chunkIndex: 0,
              totalChunks: 0,
              uploadDate: meta.uploadDate,
              fileType: "pdf",
            },
          };
        });
    }

    // Local in-memory cosine similarity search
    const allChunks: DocumentChunk[] = [];
    localChunkStore.forEach((chunks) => allChunks.push(...chunks));

    const scored = allChunks
      .filter((chunk) => chunk.embedding && chunk.embedding.length > 0)
      .map((chunk) => ({
        ...chunk,
        similarity: cosineSimilarity(queryEmbedding, chunk.embedding!),
      }))
      .filter((chunk) => chunk.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    return scored;
  },

  /**
   * List all documents
   */
  async listDocuments(): Promise<CollegeDocument[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .order("uploaded_at", { ascending: false });

      if (!error && data) {
        return data.map((d: any) => ({
          id: d.id,
          title: d.title,
          filename: d.filename,
          fileType: d.file_type,
          fileSize: d.file_size,
          totalChunks: d.total_chunks,
          uploadedAt: d.uploaded_at,
          uploadedBy: d.uploaded_by,
          status: d.status,
        }));
      }
    }

    return Array.from(localDocumentStore.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  },

  /**
   * Delete document and all associated chunks
   */
  async deleteDocument(documentId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from("document_chunks").delete().eq("document_id", documentId);
      await supabase.from("documents").delete().eq("id", documentId);
      return;
    }

    const pineconeIndex = getPineconeIndex();
    if (pineconeIndex) {
      await pineconeIndex.deleteMany({
        filter: { documentId: { $eq: documentId } },
      });
    }

    localDocumentStore.delete(documentId);
    localChunkStore.delete(documentId);
  },
};
