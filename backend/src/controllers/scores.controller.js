import { pool } from "../db/db.js";
import { UUID_REGEX } from "../utils/validation.js";

const MAX_PUNTAJE = 2147483647; // límite de INTEGER en Postgres

// Versión sencilla: todavía no pasa por el anti-cheat (CEO-30)
export async function registerScore(req, res) {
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

  try {
    const { rows } = await pool.query(
      `INSERT INTO puntajes (id_scoreboard, nombre, puntaje)
       VALUES ($1, $2, $3)
       RETURNING id, id_scoreboard, nombre, puntaje, fecha`,
      [id_scoreboard, nombreLimpio, puntaje],
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    // 23503 = foreign_key_violation: el scoreboard no existe
    if (err.code === "23503") {
      return res.status(404).json({ error: "El scoreboard no existe" });
    }
    throw err;
  }
}
