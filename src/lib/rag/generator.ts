import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { appConfig } from "@/lib/config";
import { Citation, DocumentChunk, RAGSearchResponse } from "@/types";
import { constructRAGPrompt, RAG_SYSTEM_PROMPT } from "./prompts";

export const UNKNOWN_FALLBACK_ANSWER =
  "I'm sorry, but I don't have that information in the college database. Please reach out to the campus administration or academic office for assistance.";

/**
 * Generates grounded response using retrieved chunks and conversation history.
 */
export async function generateRAGAnswer(params: {
  query: string;
  retrievedChunks: DocumentChunk[];
  history: { role: string; content: string }[];
}): Promise<RAGSearchResponse> {
  const { query, retrievedChunks, history } = params;

  // Unknown Handling Guardrail: If no chunks pass threshold
  if (!retrievedChunks || retrievedChunks.length === 0) {
    return {
      answer: UNKNOWN_FALLBACK_ANSWER,
      citations: [],
      isUnknownFallback: true,
      confidenceScore: 0,
    };
  }

  // Format citations from retrieved chunks
  const citations: Citation[] = retrievedChunks.map((chunk) => ({
    documentTitle: chunk.metadata?.filename?.replace(/\.[^/.]+$/, "") || "College Document",
    filename: chunk.metadata?.filename || "document.pdf",
    pageNumber: chunk.pageNumber || chunk.metadata?.pageNumber || 1,
    chunkSnippet: chunk.content.slice(0, 180) + "...",
    similarityScore: chunk.similarity ? Math.round(chunk.similarity * 100) / 100 : undefined,
  }));

  const contextBlocks = retrievedChunks.map((c) => ({
    title: c.metadata?.filename || "College Document",
    filename: c.metadata?.filename || "document.pdf",
    pageNumber: c.pageNumber || c.metadata?.pageNumber,
    content: c.content,
  }));

  const { userPrompt } = constructRAGPrompt({
    query,
    contextBlocks,
    history,
  });

  const provider = appConfig.llm.provider;
  let answer = "";

  try {
    if (provider === "openai") {
      if (!appConfig.llm.openaiApiKey) {
        throw new Error("OPENAI_API_KEY is missing. Please add it to your .env.local file.");
      }

      const openai = new OpenAI({ apiKey: appConfig.llm.openaiApiKey });
      const completion = await openai.chat.completions.create({
        model: appConfig.llm.openaiModel || "gpt-4o-mini",
        temperature: 0.1,
        messages: [
          { role: "system", content: RAG_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      });

      answer = completion.choices[0]?.message?.content || "";
    } else if (provider === "gemini") {
      if (!appConfig.llm.geminiApiKey) {
        throw new Error("GEMINI_API_KEY is missing. Please add it to your .env.local file.");
      }

      const modelName = appConfig.llm.geminiModel || "gemini-2.5-flash";
      const cleanModel = modelName.replace(/^models\//, "");

      // Direct robust HTTP call to Gemini API
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${appConfig.llm.geminiApiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: RAG_SYSTEM_PROMPT }] },
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.1 },
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
        // Try fallback to gemini-flash-latest
        const fbUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${appConfig.llm.geminiApiKey}`;
        const fbRes = await fetch(fbUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${RAG_SYSTEM_PROMPT}\n\n${userPrompt}` }] }],
          }),
        });
        const fbData = await fbRes.json();
        answer = fbData.candidates?.[0]?.content?.parts?.[0]?.text || "";
      } else {
        answer = data.candidates[0].content.parts[0].text;
      }
    } else {
      throw new Error(`Unsupported LLM provider: ${provider}`);
    }

    const isUnknown =
      answer.toLowerCase().includes("don't have that information") ||
      answer.toLowerCase().includes("not mentioned in the provided") ||
      answer.toLowerCase().includes("no information found");

    const averageSimilarity =
      retrievedChunks.reduce((acc, c) => acc + (c.similarity || 0.8), 0) /
      retrievedChunks.length;

    return {
      answer: answer.trim(),
      citations: isUnknown ? [] : citations,
      isUnknownFallback: isUnknown,
      confidenceScore: Math.round(averageSimilarity * 100) / 100,
    };
  } catch (error) {
    console.error("LLM Generation Error:", error);
    throw error;
  }
}
