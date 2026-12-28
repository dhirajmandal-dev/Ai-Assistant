import express from "express";
import cors from "cors";
import { prisma } from "./config/prisma.js";
import router from "./routes/index.js";

const app = express();

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.get("/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.use(router);

export default app;