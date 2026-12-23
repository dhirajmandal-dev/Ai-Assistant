import type { Request, Response } from "express";
import { chatRequestSchema } from "@ai-assistant/shared";
import { generateChatReply } from "./chat.service.js";

export const chatController = async (req: Request, res: Response) => {
    const result = chatRequestSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({ error: result.error.issues });
    }

    try {
        const reply = await generateChatReply(result.data.message);
        res.json({ reply });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "AI service failed. Please try again." });
    }
}