import { Router } from "express";
import { analyzeController } from "./analyze.controller.js";

const analyzeRouter = Router();

analyzeRouter.post("/", analyzeController);

export default analyzeRouter;