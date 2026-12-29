import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })

export const generateEmbedding = async (
    test: string,
    taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT"
) => {
    const response = await ai.models.embedContent({
        model: env.GEMINI_EMBEDDING_MODEL,
        contents: test,
        config: {
            outputDimensionality: 768,
            taskType
        }
    })

    const values = response.embeddings?.[0]?.values

    if (!values || values.length !== 768) {
        throw new Error("Embedding generation failed")
    }

    return values
}