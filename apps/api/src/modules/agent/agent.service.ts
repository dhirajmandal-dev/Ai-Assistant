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

export const handleAgentMessage = async (message: string) => {
  const result = await decideAgentTool(message);

  if (!result.functionCalls?.length) {
    return { type: "text", text: result.text };
  }

  const toolCall = result.functionCalls[0];

  if (toolCall.name === "searchDocuments") {
    const question = (toolCall.args as any)?.question || message;
    const ragResult = await askDocument(question);
    return { type: "tool", tool: "searchDocuments", ...ragResult };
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

    return {
      type: "tool",
      tool: "bookAppointment",
      text: `Appointment booked for ${appointment.service} on ${appointment.date} at ${appointment.time}.`,
      appointment,
    };
  }

  return { type: "text", text: "I cannot do that action." };
};