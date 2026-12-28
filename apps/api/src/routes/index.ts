import { Router } from "express";
import chatRouter from "../modules/chat/chat.routes.js";
import analyzeRouter from "../modules/analyze/analyze.routes.js";
import documentRouter from "../modules/document/document.routes.js";
import appointmentRouter from "../modules/appointment/appointment.routes.js";
import agentRouter from "../modules/agent/agent.routes.js";

const router = Router();

router.use("/chat", chatRouter);
router.use("/analyze", analyzeRouter);
router.use("/documents", documentRouter);
router.use("/appointment", appointmentRouter);
router.use("/agent", agentRouter);

export default router;