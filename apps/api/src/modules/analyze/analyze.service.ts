import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../../config/env.js";
import { analyzeResponseSchema } from "@ai-assistant/shared";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export const analyzeText = async (text: string) => {
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: `Analyze this text and give title, summary, maximum 5 keywords and category.\n\nText:\n${text}`,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          category: {
            type: Type.STRING,
            enum: ["technology", "business", "legal", "other"],
          },
        },
        required: ["title", "summary", "keywords", "category"],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) throw new Error("Empty AI response");

  const parsedJson = JSON.parse(rawText);

  if (Array.isArray(parsedJson.keywords)) {
    parsedJson.keywords = parsedJson.keywords.slice(0, 5);
  }

  const result = analyzeResponseSchema.safeParse(parsedJson);

  if (!result.success) {
    throw new Error("AI output does not match schema");
  }

  return result.data;
};