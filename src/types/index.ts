export type UserRole = "student" | "admin";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface DocumentChunk {
  id?: string;
  documentId: string;
  content: string;
  pageNumber?: number;
  metadata: {
    filename: string;
    pageNumber?: number;
    chunkIndex: number;
    totalChunks: number;
    uploadDate: string;
    fileType: string;
  };
  embedding?: number[];
  similarity?: number;
}

export interface CollegeDocument {
  id: string;
  title: string;
  filename: string;
  fileType: "pdf" | "txt" | "faq";
  fileSize: number;
  totalChunks: number;
  uploadedAt: string;
  uploadedBy?: string;
  status: "processing" | "indexed" | "failed";
}

export interface Citation {
  documentTitle: string;
  filename: string;
  pageNumber?: number;
  chunkSnippet: string;
  similarityScore?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
  timestamp: string;
  isUnknownFallback?: boolean;
}

export interface RAGSearchResponse {
  answer: string;
  citations: Citation[];
  isUnknownFallback: boolean;
  confidenceScore: number;
}
