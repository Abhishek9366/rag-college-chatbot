import { DocumentChunk } from "@/types";

export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

/**
 * Recursive character text splitter algorithm.
 * Splits text hierarchically by paragraphs, newlines, sentences, and words
 * to maintain semantic integrity.
 */
export function splitTextIntoChunks(
  text: string,
  options: ChunkOptions = {}
): string[] {
  const chunkSize = options.chunkSize || 1000;
  const chunkOverlap = options.chunkOverlap || 200;

  if (text.length <= chunkSize) {
    return [text.trim()].filter(Boolean);
  }

  const separators = ["\n\n", "\n", ". ", "? ", "! ", " ", ""];
  
  function split(textToSplit: string, separatorIndex: number): string[] {
    if (separatorIndex >= separators.length) {
      return [textToSplit];
    }

    const separator = separators[separatorIndex];
    const splits = separator === "" ? textToSplit.split("") : textToSplit.split(separator);
    const goodChunks: string[] = [];
    let currentChunk = "";

    for (let i = 0; i < splits.length; i++) {
      const piece = splits[i];
      const nextText = currentChunk
        ? currentChunk + separator + piece
        : piece;

      if (nextText.length > chunkSize) {
        if (currentChunk.trim().length > 0) {
          goodChunks.push(currentChunk.trim());
        }
        
        // Handle chunk overlap by keeping trailing context
        if (chunkOverlap > 0 && currentChunk.length > chunkOverlap) {
          const overlapStart = Math.max(0, currentChunk.length - chunkOverlap);
          currentChunk = currentChunk.slice(overlapStart) + separator + piece;
        } else {
          currentChunk = piece;
        }

        // If a single piece is itself too large, split it with next granular separator
        if (currentChunk.length > chunkSize) {
          const subChunks = split(currentChunk, separatorIndex + 1);
          goodChunks.push(...subChunks.slice(0, -1));
          currentChunk = subChunks[subChunks.length - 1] || "";
        }
      } else {
        currentChunk = nextText;
      }
    }

    if (currentChunk.trim().length > 0) {
      goodChunks.push(currentChunk.trim());
    }

    return goodChunks;
  }

  return split(text, 0).filter((c) => c.length > 20); // filter out tiny artifact fragments
}

/**
 * Creates structured DocumentChunks with metadata for vector embedding.
 */
export function createDocumentChunks(params: {
  documentId: string;
  filename: string;
  fileType: string;
  pages: { pageNumber: number; text: string }[];
  chunkSize?: number;
  chunkOverlap?: number;
}): DocumentChunk[] {
  const allChunks: DocumentChunk[] = [];
  const uploadDate = new Date().toISOString();

  let globalChunkIndex = 0;

  for (const page of params.pages) {
    const rawChunks = splitTextIntoChunks(page.text, {
      chunkSize: params.chunkSize,
      chunkOverlap: params.chunkOverlap,
    });

    for (const chunkText of rawChunks) {
      allChunks.push({
        documentId: params.documentId,
        content: chunkText,
        pageNumber: page.pageNumber,
        metadata: {
          filename: params.filename,
          pageNumber: page.pageNumber,
          chunkIndex: globalChunkIndex++,
          totalChunks: 0, // updated below
          uploadDate,
          fileType: params.fileType,
        },
      });
    }
  }

  // Set totalChunks across all items
  const total = allChunks.length;
  for (const chunk of allChunks) {
    chunk.metadata.totalChunks = total;
  }

  return allChunks;
}
