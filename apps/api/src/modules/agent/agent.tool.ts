import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const searchDocumentsTool = {
  name: "searchDocuments",
  description:
    "Search uploaded documents for information. Use ONLY when user asks a question about document content, policy, rules, leave, notice period, or company information. Do NOT use when user wants to book an appointment.",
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
    "Book an appointment for a service. Use only when user clearly asks to book and gives service, date, and time. If user wants appointment but date or time is missing, do NOT call any tool. Ask user for missing date and time in text. Never invent missing date or time.",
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

type HistoryMessage = {
  role: string;
  content: string;
};

export const decideAgentTool = async (
  message: string,
  history: HistoryMessage[] = []
) => {
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [
      ...history.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }],
      })),
      { role: "user", parts: [{ text: message }] },
    ],
    config: {
      systemInstruction: `You are an agent assistant. Today date is ${today}. If user asks question about document or policy, use searchDocuments. If user wants to book appointment and gives service, date, and time, use bookAppointment. If user wants appointment but date or time is missing, ask for missing information in text and do not call any tool. Never invent date or time. Answer in simple English.`,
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


export const generateAgentStep = async (contents: any[]) => {
  return ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: `
          You are an agent assistant.
          Today date is ${new Date().toISOString().slice(0, 10)}.
          If user asks question about document or policy, use searchDocuments.
          If user wants to book appointment and gives service, date, and time, use bookAppointment.
          If user wants appointment but date or time is missing, ask for missing information in text and do not call any tool.
          If user asks multiple things, use tools for each thing.
          After tool results come, give final answer in simple English covering all results.
          Never invent date or time.
          `,
      temperature: 0,
      tools: [
        { functionDeclarations: [searchDocumentsTool, bookAppointmentTool] },
      ],
    },
  });
};