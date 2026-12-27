import { Router } from "express";
import { appointmentChatController, decideToolController } from "./appointment.controller.js";

const appointmentRouter = Router();

appointmentRouter.post("/decide", decideToolController);
appointmentRouter.post("/chat", appointmentChatController);

export default appointmentRouter;