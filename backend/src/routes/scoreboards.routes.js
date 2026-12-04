import { Router } from "express";
import { crearScoreboardsController } from "../controllers/scoreboards.controller.js";
import { scoreboardsRepository } from "../repositories/scoreboards.repository.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const { listScoreboards, createScoreboard, renameScoreboard } = crearScoreboardsController(scoreboardsRepository);

export const scoreboardsRouter = Router();

scoreboardsRouter.get("/", requireAuth, listScoreboards);
scoreboardsRouter.post("/", requireAuth, createScoreboard);
scoreboardsRouter.patch("/:id", requireAuth, renameScoreboard);
