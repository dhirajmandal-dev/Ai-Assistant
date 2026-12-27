import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { decideToolCall } from "./appointment.tool.js";

const bookAppointmentSchema = z.object({
    customerName: z.string().min(2).optional(),
    service: z.string().min(2),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM"),
});

export const handleAppointmentMessage = async (message: string) => {
    const result = await decideToolCall(message);

    if (!result.functionCalls?.length) {
        return { type: "text", text: result.text };
    }

    const toolCall = result.functionCalls[0];

    if (toolCall.name !== "bookAppointment") {
        return { type: "text", text: "I cannot do that action." };
    }

    const parsed = bookAppointmentSchema.safeParse(toolCall.args);

    if (!parsed.success) {
        return {
            type: "text",
            text: "Please give service, date, and time clearly for booking.",
        };
    }

    const existing = await prisma.appointment.findFirst({
        where: {
            date: parsed.data.date,
            time: parsed.data.time,
            status: "BOOKED",
        },
    });

    if (existing) {
        return {
            type: "text",
            text: `This time slot is already booked on ${parsed.data.date} at ${parsed.data.time}. Please choose another time.`,
        };
    }

    const appointment = await prisma.appointment.create({
        data: parsed.data,
    });

    return {
        type: "tool",
        text: `Appointment booked for ${appointment.service} on ${appointment.date} at ${appointment.time}.`,
        appointment,
    };
};