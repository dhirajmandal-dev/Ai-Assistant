import { Router } from "express";
import { agentChatController } from "./agent.controller.js";

const agentRouter = Router();
agentRouter.post("/chat", agentChatController);
export default agentRouter;