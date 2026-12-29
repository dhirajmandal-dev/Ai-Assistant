import type { Request, Response } from "express";
import { getConversationMessages, handleAgentMessage } from "./agent.service.js";

export const agentChatController = async (req: Request, res: Response) => {
  const { message, conversationId } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message is required" });
  }

  if (message.length > 1000) {
    return res.status(400).json({ error: "Message is too long. Maximum 1000 characters." });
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

export const conversationMessagesController = async (req: Request, res: Response) => {
  const conversationId = String(req.params.conversationId);
  const messages = await getConversationMessages(conversationId);
  res.json({ messages });
};