import type { Request, Response } from "express";
import { handleAgentMessage } from "./agent.service.js";

export const agentChatController = async (req: Request, res: Response) => {
  const { message, conversationId } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const result = await handleAgentMessage(
      message,
      conversationId
    );
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Agent chat failed" });
  }
};