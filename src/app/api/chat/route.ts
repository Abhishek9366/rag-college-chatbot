import { NextRequest, NextResponse } from "next/server";
import { generateEmbedding } from "@/lib/rag/embeddings";
import { vectorStore } from "@/lib/rag/vectorStore";
import { generateRAGAnswer, UNKNOWN_FALLBACK_ANSWER } from "@/lib/rag/generator";
import { appConfig } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, history = [] } = body;

    if (!query || typeof query !== "string" || !query.trim()) {
      return NextResponse.json({ error: "A valid query is required" }, { status: 400 });
    }

    const trimmedQuery = query.trim();

    // Check if any LLM API key is configured
    if (!appConfig.llm.openaiApiKey && !appConfig.llm.geminiApiKey) {
      return NextResponse.json(
        {
          answer:
            "⚠️ **API Key Required**: Please configure either `OPENAI_API_KEY` or `GEMINI_API_KEY` in your `.env.local` file to enable real-time embeddings and generation.",
          citations: [],
          isUnknownFallback: true,
          confidenceScore: 0,
        },
        { status: 200 }
      );
    }

    // 1. Convert user query to embedding vector
    const queryEmbedding = await generateEmbedding(trimmedQuery);

    // 2. Perform similarity search in Vector DB
    const topChunks = await vectorStore.searchSimilarChunks(
      queryEmbedding,
      appConfig.rag.topK,
      appConfig.rag.similarityThreshold
    );

    // 3. Unknown Question Guardrail Check
    if (!topChunks || topChunks.length === 0) {
      return NextResponse.json({
        answer: UNKNOWN_FALLBACK_ANSWER,
        citations: [],
        isUnknownFallback: true,
        confidenceScore: 0,
      });
    }

    // 4. Grounded LLM Generation with Context Injection & History
    const ragResponse = await generateRAGAnswer({
      query: trimmedQuery,
      retrievedChunks: topChunks,
      history,
    });

    return NextResponse.json(ragResponse);
  } catch (error: any) {
    console.error("RAG Chat API Error:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to process chat query",
        answer: "An error occurred while retrieving information from the college knowledge base.",
      },
      { status: 500 }
    );
  }
}
