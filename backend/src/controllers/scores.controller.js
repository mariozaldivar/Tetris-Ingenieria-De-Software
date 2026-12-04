import { esUuid } from "../utils/validation.js";

const LIMITE_DEFAULT = 10;
const LIMITE_MAX = 100;

export const crearScoresController = (almacenamiento) => {
  const getScores = async (req, res) => {
    const id = req.query.id;

    let limite = LIMITE_DEFAULT;
    if (req.query.limit !== undefined) {
      limite = Number(req.query.limit);
    }

    if (!esUuid(id)) {
      res.status(400);
      throw new Error("El parámetro id no es un UUID válido");
    }

    if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MAX) {
      res.status(400);
      throw new Error(`limit debe ser un entero de 1 a ${LIMITE_MAX}`);
    }

    const leaderboard = await almacenamiento.obtenerPuntajes(id, limite);

    if (!leaderboard) {
      res.status(404);
      throw new Error("El scoreboard no existe");
    }

    res.status(200).json(leaderboard);
  };

  // Deshabilitado: registrar un puntaje directo se saltaba el anti-cheat
  // const registerScore = async (req, res) => {
  //   const { nombre, puntaje, id_scoreboard } = req.body || {};
  //   const nombreLimpio = limpiarTexto(nombre);
  //
  //   if (nombreLimpio.length < 1 || nombreLimpio.length > 10) {
  //     res.status(400);
  //     throw new Error("El nombre debe tener de 1 a 10 caracteres");
  //   }
  //
  //   if (!Number.isInteger(puntaje) || puntaje < 0 || puntaje > 2147483647) {
  //     res.status(400);
  //     throw new Error("El puntaje debe ser un entero no negativo");
  //   }
  //
  //   if (!esUuid(id_scoreboard)) {
  //     res.status(400);
  //     throw new Error("id_scoreboard no es un UUID válido");
  //   }
  //
  //   const guardado = await almacenamiento.guardarPuntaje({
  //     idScoreboard: id_scoreboard,
  //     nombre: nombreLimpio,
  //     puntaje,
  //   });
  //
  //   if (!guardado) {
  //     res.status(404);
  //     throw new Error("El scoreboard no existe");
  //   }
  //
  //   res.status(201).json(guardado);
  // };

  return { getScores };
};
