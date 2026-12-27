import { Router } from "express";
import { decideToolController } from "./appointment.controller.js";

const appointmentRouter = Router();

appointmentRouter.post("/decide", decideToolController);

export default appointmentRouter;