import { Router } from "express";
import documentRouter from "../modules/document/document.routes.js";
import agentRouter from "../modules/agent/agent.routes.js";

const router = Router();

router.use("/documents", documentRouter);
router.use("/agent", agentRouter);

export default router;