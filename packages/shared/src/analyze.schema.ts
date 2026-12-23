import { z } from "zod";


export const analyzeRequestSchema = z.object({
  text: z.string().min(10, "Text must be at least 10 characters"),
});

export const analyzeResponseSchema = z.object({
  title: z.string(),
  summary: z.string(),
  keywords: z.array(z.string()).min(1).max(5),
  category: z.enum(["technology", "business", "legal", "other"]),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;

