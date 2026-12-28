import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { generateAgentStep } from "./agent.tool.js";
import { askDocument } from "../document/document.rag.js";

const bookAppointmentSchema = z.object({
  customerName: z.string().min(2).optional(),
  service: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

const executeTool = async (toolCall: any, message: string) => {
  if (toolCall.name === "searchDocuments") {
    const question = toolCall.args?.question || message;
    const ragResult = await askDocument(question);
    return { tool: "searchDocuments", answer: ragResult.answer, sources: ragResult.sources };
  }

  if (toolCall.name === "bookAppointment") {
    const parsed = bookAppointmentSchema.safeParse(toolCall.args);

    if (!parsed.success) {
      return { tool: "bookAppointment", error: "Missing or invalid service, date, or time." };
    }

    const appointmentDateTime = new Date(`${parsed.data.date}T${parsed.data.time}:00`);

    if (appointmentDateTime < new Date()) {
      return { tool: "bookAppointment", error: "Appointment date and time is in the past. Ask user for future date and time." };
    }

    const existing = await prisma.appointment.findFirst({
      where: { date: parsed.data.date, time: parsed.data.time, status: "BOOKED" },
    });

    if (existing) {
      return { tool: "bookAppointment", error: "This time slot is already booked." };
    }

    const appointment = await prisma.appointment.create({ data: parsed.data });
    return { tool: "bookAppointment", appointment };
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