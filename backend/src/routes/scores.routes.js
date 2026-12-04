import { Router } from "express";
import { crearScoresController } from "../controllers/scores.controller.js";
import { puntajesRepository } from "../repositories/puntajes.repository.js";

// Aquí se decide qué implementación de almacenamiento usa el controlador
const { getScores, registerScore } = crearScoresController(puntajesRepository);

export const scoresRouter = Router();

scoresRouter.get("/", getScores);
scoresRouter.post("/", registerScore);
