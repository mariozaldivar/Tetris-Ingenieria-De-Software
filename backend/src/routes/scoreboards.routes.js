import { Router } from "express";
import { createScoreboard, renameScoreboard } from "../controllers/scoreboards.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

export const scoreboardsRouter = Router();

scoreboardsRouter.post("/", requireAuth, createScoreboard);
scoreboardsRouter.patch("/:id", requireAuth, renameScoreboard);
