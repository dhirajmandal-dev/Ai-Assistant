import type { Request, Response } from "express";
import { chatRequestSchema } from "@ai-assistant/shared";
import { generateChatReplyStream } from "./chat.service.js";

export const chatController = async (req: Request, res: Response) => {
  const result = chatRequestSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await generateChatReplyStream(result.data.message);

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error(error);
    res.write(`data: ${JSON.stringify({ error: "AI service failed" })}\n\n`);
    res.end();
  }
};