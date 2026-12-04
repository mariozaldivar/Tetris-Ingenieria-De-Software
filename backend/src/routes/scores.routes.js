import { Router } from "express";
import { crearScoresController } from "../controllers/scores.controller.js";
import { puntajesRepository } from "../repositories/puntajes.repository.js";

const { getScores } = crearScoresController(puntajesRepository);

export const scoresRouter = Router();

scoresRouter.get("/", getScores);

// Deshabilitado: registrar un puntaje directo se saltaba el anti-cheat
// scoresRouter.post("/", registerScore);
