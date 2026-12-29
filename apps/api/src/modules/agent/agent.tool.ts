import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../../config/env.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const searchDocumentsTool = {
  name: "searchDocuments",
  description: `
Search uploaded documents for information.
Use only when user asks question about document content, policy, rules, or company information.
Do not use when user wants to create support ticket or check ticket status.
  `,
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

const createTicketTool = {
  name: "createTicket",
  description: `
Create a support ticket for user issue.
Use only when user clearly asks to create ticket, or user confirms ticket creation after agent offers it.
Email is required for ticket creation. If email is missing, ask user for email and do not call tool.
Do not use for document questions.
Do not use only because user reported a problem. First help, then ask confirmation.
Never invent issue details. Ask user if title or description is missing.
  `,
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Short issue title" },
      description: { type: Type.STRING, description: "Full issue description" },
      priority: { type: Type.STRING, description: "LOW, MEDIUM, or HIGH" },
      email: { type: Type.STRING, description: "User email if given" },
    },
    required: ["title", "description", "email"],
  },
};

const checkTicketStatusTool = {
  name: "checkTicketStatus",
  description: `
Check status of existing support ticket.
Use when user asks ticket status and gives ticket id or email.
Do not use when user wants to create new ticket.
Never invent ticket id or email.
  `,
  parameters: {
    type: Type.OBJECT,
    properties: {
      ticketId: { type: Type.STRING, description: "Ticket id if given" },
      email: { type: Type.STRING, description: "User email if given" },
    },
  },
};

export const generateAgentStep = async (contents: any[]) => {
  return ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: `
You are a support agent assistant.
Today date is ${new Date().toISOString().slice(0, 10)}.
If user asks question about document or policy, use searchDocuments.
If user clearly asks to create ticket and gives issue details, use createTicket.
If user only reports a problem, first try to help using searchDocuments.
If user asks an information question and document answer is found, give answer only. Do not offer ticket. Do not ask if issue is solved.
If user reports a problem, give solution if found in documents, then ask if issue is solved or user wants support ticket.
If document answer is not found, offer to create support ticket and wait for user confirmation.
Do not create ticket without user confirmation, unless user clearly asked to create ticket.
If user asks ticket status with ticket id or email, use checkTicketStatus.
If required information is missing, ask user in text and do not call any tool.
If user asks multiple things, use tools for each thing.
After tool results come, give final answer in simple English covering all results.
Never invent ticket id, email, or issue details.
      `,
      temperature: 0,
      tools: [
        {
          functionDeclarations: [
            searchDocumentsTool,
            createTicketTool,
            checkTicketStatusTool,
          ],
        },
      ],
    },
  });
};