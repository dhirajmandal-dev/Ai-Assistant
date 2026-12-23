import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })

export const generateChatReply = async (message: string) => {
    const response = ai.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: message,
        config: {
            systemInstruction:
                "You are a document assistant. Answer in simple English. If you do not know, say you do not know.",
            temperature: 0.2,
        }

    })
    return (await response).text
}

export const generateChatReplyStream = async (message: string) => {
    const response = ai.models.generateContentStream({
        model: env.GEMINI_MODEL,
        contents: message,
        config: {
            systemInstruction:
                "You are a document assistant. Answer in simple English. If you do not know, say you do not know.",
            temperature: 0.2,
        }

    })
    return response
}