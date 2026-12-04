import { esUuid, limpiarTexto } from "../utils/validation.js";

const NOMBRE_MAX = 50;

export const crearScoreboardsController = (almacenamiento) => {
  const listScoreboards = async (req, res) => {
    const scoreboards = await almacenamiento.listarDeUsuario(req.user.id);
    res.status(200).json(scoreboards);
  };

  const createScoreboard = async (req, res) => {
    const body = req.body || {};
    const nombre = limpiarTexto(body.nombre);

    if (nombre.length < 1 || nombre.length > NOMBRE_MAX) {
      res.status(400);
      throw new Error(`El nombre debe tener de 1 a ${NOMBRE_MAX} caracteres`);
    }

    const scoreboard = await almacenamiento.crear(req.user.id, nombre);

    if (!scoreboard) {
      res.status(401);
      throw new Error("El usuario ya no existe");
    }

    res.status(201).json(scoreboard);
  };

  const renameScoreboard = async (req, res) => {
    const id = req.params.id;
    const body = req.body || {};
    const nombre = limpiarTexto(body.nombre);

    if (!esUuid(id)) {
      res.status(400);
      throw new Error("El id no es un UUID válido");
    }

    if (nombre.length < 1 || nombre.length > NOMBRE_MAX) {
      res.status(400);
      throw new Error(`El nombre debe tener de 1 a ${NOMBRE_MAX} caracteres`);
    }

    const scoreboard = await almacenamiento.renombrar(id, req.user.id, nombre);

    // Mismo 404 si no existe o si es de otro usuario, para no revelar scoreboards ajenos
    if (!scoreboard) {
      res.status(404);
      throw new Error("Scoreboard no encontrado");
    }

    res.status(200).json(scoreboard);
  };

  return { listScoreboards, createScoreboard, renameScoreboard };
};
