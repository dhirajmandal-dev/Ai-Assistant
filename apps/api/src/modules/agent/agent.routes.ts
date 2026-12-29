import { Router } from "express";
import { agentChatController, conversationMessagesController } from "./agent.controller.js";

const agentRouter = Router();
agentRouter.post("/chat", agentChatController);
agentRouter.get("/conversations/:conversationId/messages", conversationMessagesController);
export default agentRouter;