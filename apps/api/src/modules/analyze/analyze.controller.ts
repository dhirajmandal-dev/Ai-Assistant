import type { Request, Response } from "express";
import { analyzeRequestSchema } from "@ai-assistant/shared";
import { analyzeText } from "./analyze.service.js";

export const analyzeController = async (req: Request, res: Response) => {
  const result = analyzeRequestSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }

  try {
    const data = await analyzeText(result.data.text);
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI analysis failed. Please try again." });
  }
};