import express from "express";
import cors from 'cors'
import { chatRequestSchema } from "@ai-assistant/shared";
import chatRouter from "./modules/chat/chat.routes.js";
import analyzeRouter from "./modules/analyze/analyze.routes.js";
import {prisma}  from "./config/prisma.js"
import documentRouter from "./modules/document/document.routes.js";
import appointmentRouter from "./modules/appointment/appointment.routes.js";
import agentRouter from "./modules/agent/agent.routes.js";
const app = express();
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.get("/health", async(req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.post("/test-shared", (req, res) => {
  const result = chatRequestSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }
  res.json({ message: "Shared schema working", data: result.data });
});

app.use("/chat", chatRouter);
app.use("/analyze", analyzeRouter);
app.use("/documents", documentRouter);
app.use("/appointment", appointmentRouter);
app.use("/agent", agentRouter);

export default app;