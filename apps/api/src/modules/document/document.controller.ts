import type { Request, Response } from "express";
import { processPdfUpload } from "./document.service.js";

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