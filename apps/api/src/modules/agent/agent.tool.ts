import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const searchDocumentsTool = {
  name: "searchDocuments",
  description:
    "Search uploaded documents for information. Use when user asks question about document, policy, rules, or company information.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      question: {
        type: Type.STRING,
        description: "User question to search in documents",
      },
    },
    required: ["question"],
  },
};

const bookAppointmentTool = {
  name: "bookAppointment",
  description:
    "Book an appointment for a service. Use only when user clearly asks to book and gives service, date, and time. Never invent missing date or time.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      customerName: { type: Type.STRING, description: "Name of the customer" },
      service: { type: Type.STRING, description: "Service name" },
      date: { type: Type.STRING, description: "Date in YYYY-MM-DD format" },
      time: { type: Type.STRING, description: "Time in HH:MM 24-hour format" },
    },
    required: ["service", "date", "time"],
  },
};

export const decideAgentTool = async (message: string) => {
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: message,
    config: {
      systemInstruction: `You are an agent assistant. Today date is ${today}. Use searchDocuments for document questions. Use bookAppointment only when user asks to book and gives service, date, and time. If date or time is missing, ask user. Never invent. Answer in simple English.`,
      temperature: 0,
      tools: [
        { functionDeclarations: [searchDocumentsTool, bookAppointmentTool] },
      ],
    },
  });

  const functionCalls = response.functionCalls;

  return {
    text: functionCalls?.length ? undefined : response.text,
    functionCalls,
  };
};