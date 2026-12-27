import type { Request, Response } from "express";
import { processPdfUpload } from "./document.service.js";
import { searchSimilarChunks } from "./document.search.js";
import { askDocument } from "./document.rag.js";

export const uploadDocumentController = async (
  req: Request,
  res: Response
) => {
  if (!req.file) {
    return res.status(400).json({ error: "PDF file is required" });
  }

  try {
    const result = await processPdfUpload(req.file.buffer, req.file.originalname);
    res.status(201).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to process PDF" });
  }
};

export const searchDocumentController = async (
  req: Request,
  res: Response
) => {
  const { question } = req.body;

  if (!question || typeof question !== "string") {
    return res.status(400).json({ error: "Question is required" });
  }

  try {
    const results = await searchSimilarChunks(question);
    res.json({ question, results });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Search failed" });
  }
};

export const askDocumentController = async (
  req: Request,
  res: Response
) => {
  const { question } = req.body;

  if (!question || typeof question !== "string") {
    return res.status(400).json({ error: "Question is required" });
  }

  try {
    const result = await askDocument(question);
    res.json({ question, ...result });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to answer question" });
  }
};