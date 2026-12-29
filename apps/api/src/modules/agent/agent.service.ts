import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { generateAgentStep } from "./agent.tool.js";
import { askDocument } from "../document/document.rag.js";

const createTicketSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(10),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  email: z.email(),
});

const executeTool = async (toolCall: any, message: string) => {
  if (toolCall.name === "searchDocuments") {
    const question = toolCall.args?.question || message;
    const ragResult = await askDocument(question);
    return { tool: "searchDocuments", answer: ragResult.answer, sources: ragResult.sources };
  }

  if (toolCall.name === "createTicket") {
    const parsed = createTicketSchema.safeParse(toolCall.args);

    if (!parsed.success) {
      return { tool: "createTicket", error: "Missing or invalid ticket details. Title, description, and valid email are required. Ask user for missing information." };
    }

    const ticket = await prisma.ticket.create({ data: parsed.data });
    return { tool: "createTicket", ticket };
  }

  if (toolCall.name === "checkTicketStatus") {
    const { ticketId, email } = toolCall.args || {};

    if (!ticketId && !email) {
      return { tool: "checkTicketStatus", error: "Ticket id or email is missing. Ask user." };
    }

    const ticket = ticketId
      ? await prisma.ticket.findUnique({ where: { id: ticketId } })
      : await prisma.ticket.findFirst({
        where: { email },
        orderBy: { createdAt: "desc" },
      });

    if (!ticket) {
      return { tool: "checkTicketStatus", error: "Ticket not found." };
    }

    return { tool: "checkTicketStatus", ticket };
  }

  return { tool: toolCall.name, error: "Unknown tool." };
};

export const handleAgentMessage = async (
  message: string,
  conversationId?: string
) => {
  const conversation = conversationId
    ? await prisma.conversation.findUnique({ where: { id: conversationId } })
    : await prisma.conversation.create({ data: {} });

  if (!conversation) {
    return { type: "text", text: "Conversation not found." };
  }

  const recentMessages = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const previousMessages = recentMessages.reverse();

  await prisma.message.create({
    data: { conversationId: conversation.id, role: "user", content: message },
  });

  const contents: any[] = [
    ...previousMessages.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const toolResults: any[] = [];
  const MAX_STEPS = 3;
  let finalText = "";

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await generateAgentStep(contents);
    const functionCalls = response.functionCalls;

    if (!functionCalls?.length) {
      finalText = response.text || "";
      break;
    }

    contents.push(response.candidates![0].content);

    const functionResponseParts = [];

    for (const toolCall of functionCalls) {
      const result = await executeTool(toolCall, message);
      toolResults.push(result);
      functionResponseParts.push({
        functionResponse: {
          name: toolCall.name,
          response: { result },
        },
      });
    }

    contents.push({ role: "user", parts: functionResponseParts });
  }

  if (!finalText) {
    finalText = "I completed the requested actions.";
  }

  await prisma.message.create({
    data: { conversationId: conversation.id, role: "assistant", content: finalText },
  });

  return {
    type: toolResults.length ? "tool" : "text",
    text: finalText,
    toolResults,
    conversationId: conversation.id,
  };
};

export const getConversationMessages = async (conversationId: string) => {
  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, content: true, createdAt: true },
  });
};