import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { decideAgentTool } from "./agent.tool.js";
import { askDocument } from "../document/document.rag.js";

const bookAppointmentSchema = z.object({
  customerName: z.string().min(2).optional(),
  service: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export const handleAgentMessage = async (
  message: string,
  conversationId?: string
) => {

  const conversation = conversationId ?
    await prisma.conversation.findUnique({
      where: { id: conversationId }
    }) : await prisma.conversation.create({ data: {} })

  if (!conversation) {
    return { type: "text", text: "Conversation not found." }
  }

  const previousMessages = await prisma.message.findMany({
    where: {
      conversationId: conversation.id,
    },
    orderBy: { createdAt: "asc" },
    take: 10
  })

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content: message
    }
  })

  const result = await decideAgentTool(message, previousMessages);


  if (!result.functionCalls?.length) {
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: result.text || "",
      },
    });
    return {
      type: "text",
      text: result.text,
      conversationId: conversation.id
    };
  }

  const toolCall = result.functionCalls[0];

  if (toolCall.name === "searchDocuments") {
    const question = (toolCall.args as any)?.question || message;
    const ragResult = await askDocument(question);
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: ragResult.answer ||
          ""
      },
    });

    return {
      type: "tool",
      tool: "searchDocuments",
      ...ragResult,
      conversationId: conversation.id
    };
  }

  if (toolCall.name === "bookAppointment") {
    const parsed = bookAppointmentSchema.safeParse(toolCall.args);

    if (!parsed.success) {
      return { type: "text", text: "Please give service, date, and time clearly." };
    }

    const existing = await prisma.appointment.findFirst({
      where: { date: parsed.data.date, time: parsed.data.time, status: "BOOKED" },
    });

    if (existing) {
      return { type: "text", text: "This time slot is already booked. Please choose another time." };
    }

    const appointment = await prisma.appointment.create({ data: parsed.data });

    const confirmation = `Appointment booked for ${appointment.service} on ${appointment.date} at ${appointment.time}.`;

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: confirmation
      },
    });

    return {
      type: "tool",
      tool: "bookAppointment",
      text: confirmation,
      appointment,
      conversationId: conversation.id,
    };
  }

  return { type: "text", text: "I cannot do that action." };
};