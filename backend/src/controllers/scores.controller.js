import { UUID_REGEX } from "../utils/validation.js";

const MAX_PUNTAJE = 2147483647; // límite de INTEGER en Postgres
const LIMITE_DEFAULT = 10;
const LIMITE_MAX = 100;

// El controlador recibe el almacenamiento en vez de importarlo (DIP):
// solo conoce los métodos guardarPuntaje y obtenerPuntajes, no la base de datos.
export function crearScoresController(almacenamiento) {
  // Público: cualquiera con el enlace del scoreboard puede ver su leaderboard
  async function getScores(req, res) {
    const { id } = req.query;
    const limite = req.query.limit === undefined ? LIMITE_DEFAULT : Number(req.query.limit);

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: "El parámetro id no es un UUID válido" });
    }
    if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MAX) {
      return res.status(400).json({ error: `limit debe ser un entero de 1 a ${LIMITE_MAX}` });
    }

    const leaderboard = await almacenamiento.obtenerPuntajes(id, limite);
    if (!leaderboard) {
      return res.status(404).json({ error: "El scoreboard no existe" });
    }
    return res.json(leaderboard);
  }

  // Versión sencilla: todavía no pasa por el anti-cheat (CEO-30)
  async function registerScore(req, res) {
    const { nombre, puntaje, id_scoreboard } = req.body ?? {};
    const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";

    if (nombreLimpio.length < 1 || nombreLimpio.length > 10) {
      return res.status(400).json({ error: "El nombre debe tener de 1 a 10 caracteres" });
    }
    if (!Number.isInteger(puntaje) || puntaje < 0 || puntaje > MAX_PUNTAJE) {
      return res.status(400).json({ error: "El puntaje debe ser un entero no negativo" });
    }
    if (typeof id_scoreboard !== "string" || !UUID_REGEX.test(id_scoreboard)) {
      return res.status(400).json({ error: "id_scoreboard no es un UUID válido" });
    }

    const guardado = await almacenamiento.guardarPuntaje({
      idScoreboard: id_scoreboard,
      nombre: nombreLimpio,
      puntaje,
    });
    if (!guardado) {
      return res.status(404).json({ error: "El scoreboard no existe" });
    }
    return res.status(201).json(guardado);
  }

  return { getScores, registerScore };
}
