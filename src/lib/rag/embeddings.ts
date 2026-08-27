import OpenAI from "openai";
import { appConfig } from "@/lib/config";

/**
 * Generates vector embeddings for a given text or batch of texts using configured provider.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const provider = appConfig.llm.provider;

  if (provider === "openai") {
    if (!appConfig.llm.openaiApiKey) {
      throw new Error(
        "OPENAI_API_KEY is not configured. Please add it to .env.local to generate embeddings."
      );
    }
    const openai = new OpenAI({ apiKey: appConfig.llm.openaiApiKey });
    const response = await openai.embeddings.create({
      model: appConfig.llm.openaiEmbeddingModel || "text-embedding-3-small",
      input: text.replace(/\n/g, " "),
    });
    return response.data[0].embedding;
  }

  if (provider === "gemini") {
    if (!appConfig.llm.geminiApiKey) {
      throw new Error(
        "GEMINI_API_KEY is not configured. Please add it to .env.local to generate embeddings."
      );
    }

    const modelName = appConfig.llm.geminiEmbeddingModel || "gemini-embedding-001";
    const cleanModel = modelName.replace(/^models\//, "");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:embedContent?key=${appConfig.llm.geminiApiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text: text.replace(/\n/g, " ") }] },
        outputDimensionality: 768,
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.embedding) {
      // Fallback try without outputDimensionality or standard embed
      const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${appConfig.llm.geminiApiKey}`;
      const fbRes = await fetch(fallbackUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: { parts: [{ text: text.replace(/\n/g, " ") }] },
        }),
      });
      const fbData = await fbRes.json();
      if (fbData.embedding?.values) {
        return fbData.embedding.values.slice(0, 768);
      }
      throw new Error(data.error?.message || "Failed to generate Gemini embedding");
    }

    return data.embedding.values;
  }

  throw new Error(`Unsupported LLM provider: ${provider}`);
}

/**
 * Generates embeddings in batches for high throughput during document ingestion.
 */
export async function generateBatchEmbeddings(
  texts: string[],
  batchSize = 5
): Promise<number[][]> {
  const embeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const promises = batch.map((t) => generateEmbedding(t));
    const batchResults = await Promise.all(promises);
    embeddings.push(...batchResults);
  }

  return embeddings;
}

/**
 * Calculates cosine similarity between two vector embeddings.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
