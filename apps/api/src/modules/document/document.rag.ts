import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { searchSimilarChunks } from "./document.search.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export const askDocument = async (question: string) => {
  const chunks = await searchSimilarChunks(question);

  if (chunks.length === 0) {
    return {
      answer: "I do not know. No document found.",
      sources: [],
    };
  }

  const context = chunks
    .map((chunk, index) => `[Source ${index + 1}]\n${chunk.content}`)
    .join("\n\n");

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: `Context:\n${context}\n\nQuestion: ${question}`,
    config: {
      systemInstruction:
        "You are a document assistant. Answer only from the given context. If the answer is not in the context, say: I do not know. Answer in simple English.",
      temperature: 0.2,
    },
  });

  return {
    answer: response.text,
    sources: chunks.map((chunk) => ({
      chunkIndex: chunk.chunkIndex,
      documentId: chunk.documentId,
      distance: chunk.distance,
    })),
  };
};