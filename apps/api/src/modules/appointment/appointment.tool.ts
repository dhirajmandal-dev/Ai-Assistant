import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const bookAppointmentTool = {
  name: "bookAppointment",
  description:
    "Book an appointment for a service. Use this only when user clearly asks to book an appointment and gives service, date, and time. Never invent missing date or time.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      customerName: {
        type: Type.STRING,
        description: "Name of the customer",
      },
      service: {
        type: Type.STRING,
        description: "Service name, for example GST registration or printing",
      },
      date: {
        type: Type.STRING,
        description: "Appointment date in YYYY-MM-DD format",
      },
      time: {
        type: Type.STRING,
        description: "Appointment time in HH:MM 24-hour format",
      },
    },
    required: ["service", "date", "time"],
  },
};

export const decideToolCall = async (message: string) => {
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: message,
    config: {
      systemInstruction: `You are an assistant. Today date is ${today}. If user asks to book appointment and gives service, date, and time, call bookAppointment tool. If date or time is missing, do not call tool. Ask user for missing date or time. Never invent date or time. Otherwise answer normally.`,
      temperature: 0,
      tools: [{ functionDeclarations: [bookAppointmentTool] }],
    },
  });

  const functionCalls = response.functionCalls;

  return {
    text: functionCalls?.length ? undefined : response.text,
    functionCalls,
  };
};