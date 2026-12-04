import { Router } from "express";
import { registerScore } from "../controllers/scores.controller.js";

export const scoresRouter = Router();

scoresRouter.post("/", registerScore);
