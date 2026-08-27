import { NextRequest, NextResponse } from "next/server";
import { parseUploadedDocument } from "@/lib/rag/parser";
import { createDocumentChunks } from "@/lib/rag/chunker";
import { generateBatchEmbeddings } from "@/lib/rag/embeddings";
import { vectorStore } from "@/lib/rag/vectorStore";
import { appConfig } from "@/lib/config";
import { CollegeDocument } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const documents = await vectorStore.listDocuments();
    return NextResponse.json({ documents });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const directTitle = formData.get("title") as string | null;
    const directContent = formData.get("content") as string | null;
    const directType = (formData.get("type") as string) || "txt";

    let filename = "";
    let fileBuffer: Buffer;
    let fileType: "pdf" | "txt" | "faq" = "txt";
    let fileSize = 0;

    if (file) {
      filename = file.name;
      fileSize = file.size;
      const arrayBuffer = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
    } else if (directContent) {
      filename = `${directTitle || "Custom Notes"}.txt`;
      fileBuffer = Buffer.from(directContent, "utf-8");
      fileSize = fileBuffer.length;
      fileType = directType === "faq" ? "faq" : "txt";
    } else {
      return NextResponse.json(
        { error: "No file or text content provided for ingestion" },
        { status: 400 }
      );
    }

    // 1. Parse document into pages & raw text
    const parsed = await parseUploadedDocument(fileBuffer, filename);
    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 2. Chunking with Recursive Character Text Splitter
    const chunks = createDocumentChunks({
      documentId,
      filename: parsed.filename,
      fileType: parsed.fileType,
      pages: parsed.pages,
      chunkSize: appConfig.rag.chunkSize,
      chunkOverlap: appConfig.rag.chunkOverlap,
    });

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "No readable content found in document" },
        { status: 400 }
      );
    }

    // 3. Generate Vector Embeddings
    const textsToEmbed = chunks.map((c) => c.content);
    let embeddings: number[][] = [];
    try {
      embeddings = await generateBatchEmbeddings(textsToEmbed);
      chunks.forEach((chunk, idx) => {
        chunk.embedding = embeddings[idx];
      });
    } catch (embedError: any) {
      console.warn("Embedding generation failed (missing API key or rate limit):", embedError.message);
      // If no API key configured yet, return clear prompt error
      if (!appConfig.llm.openaiApiKey && !appConfig.llm.geminiApiKey) {
        return NextResponse.json(
          {
            error: "Cannot generate embeddings: OPENAI_API_KEY or GEMINI_API_KEY is not configured in .env.local.",
          },
          { status: 400 }
        );
      }
      throw embedError;
    }

    // 4. Save metadata and vectors
    const documentRecord: CollegeDocument = {
      id: documentId,
      title: parsed.title,
      filename: parsed.filename,
      fileType: parsed.fileType,
      fileSize,
      totalChunks: chunks.length,
      uploadedAt: new Date().toISOString(),
      uploadedBy: "admin",
      status: "indexed",
    };

    await vectorStore.saveDocumentMetadata(documentRecord);
    await vectorStore.insertChunks(chunks);

    return NextResponse.json({
      success: true,
      document: documentRecord,
      chunksCount: chunks.length,
      message: `Successfully indexed ${chunks.length} chunks from "${parsed.filename}"`,
    });
  } catch (error: any) {
    console.error("Document Ingestion Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process and index document" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Document ID is required" }, { status: 400 });
    }

    await vectorStore.deleteDocument(id);
    return NextResponse.json({
      success: true,
      message: `Document ${id} and all related chunks deleted`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
