import { Router } from "express";
import { appointmentChatController } from "./appointment.controller.js";

const appointmentRouter = Router();

appointmentRouter.post("/chat", appointmentChatController);

export default appointmentRouter;