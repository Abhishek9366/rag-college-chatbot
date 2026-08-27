export const appConfig = {
  llm: {
    provider: (process.env.LLM_PROVIDER || "openai") as "openai" | "gemini",
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
    openaiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
    geminiApiKey: process.env.GEMINI_API_KEY || "",
    geminiModel: process.env.GEMINI_MODEL || "gemini-1.5-flash",
    geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "text-embedding-004",
  },
  vectorDb: {
    provider: (process.env.VECTOR_DB_PROVIDER || "supabase") as "supabase" | "pinecone",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
    pineconeApiKey: process.env.PINECONE_API_KEY || "",
    pineconeIndex: process.env.PINECONE_INDEX || "college-chatbot",
  },
  auth: {
    secret: process.env.AUTH_SECRET || "default-dev-secret-change-in-production",
    adminEmail: process.env.ADMIN_EMAIL || "admin@college.edu",
    adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD || "admin@college2026",
  },
  rag: {
    similarityThreshold: parseFloat(process.env.RAG_SIMILARITY_THRESHOLD || "0.60"),
    topK: parseInt(process.env.RAG_TOP_K || "4", 10),
    chunkSize: parseInt(process.env.CHUNK_SIZE || "1000", 10),
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || "200", 10),
  },
};
