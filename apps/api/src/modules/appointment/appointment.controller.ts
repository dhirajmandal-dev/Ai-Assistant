import type { Request, Response } from "express";
import { decideToolCall } from "./appointment.tool.js";
import { handleAppointmentMessage } from "./appointment.service.js";

export const decideToolController = async (req: Request, res: Response) => {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
    }

    try {
        const result = await decideToolCall(message);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Tool decision failed" });
    }
};

export const appointmentChatController = async (
    req: Request,
    res: Response
) => {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
    }

    try {
        const result = await handleAppointmentMessage(message);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Appointment chat failed" });
    }
};