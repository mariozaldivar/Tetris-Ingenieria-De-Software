import { pool } from "../db/db.js";

// Implementación en Postgres de la interfaz de almacenamiento de puntajes.
// Cualquier objeto con estos mismos métodos puede sustituirla (p. ej. datos falsos en pruebas).
export const puntajesRepository = {
  // Regresa el puntaje guardado, o null si el scoreboard no existe
  async guardarPuntaje({ idScoreboard, nombre, puntaje }) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO puntajes (id_scoreboard, nombre, puntaje)
         VALUES ($1, $2, $3)
         RETURNING id, id_scoreboard, nombre, puntaje, fecha`,
        [idScoreboard, nombre, puntaje],
      );
      return rows[0];
    } catch (err) {
      // 23503 = foreign_key_violation
      if (err.code === "23503") return null;
      throw err;
    }
  },

  // Regresa { scoreboard, scores }, o null si el scoreboard no existe
  async obtenerPuntajes(idScoreboard, limite) {
    const scoreboard = await pool.query("SELECT id, nombre FROM scoreboards WHERE id = $1", [idScoreboard]);
    if (!scoreboard.rows[0]) return null;

    // En empate gana quien lo logró primero; usa el índice idx_puntajes_leaderboard
    const { rows } = await pool.query(
      `SELECT nombre, puntaje, fecha FROM puntajes
       WHERE id_scoreboard = $1
       ORDER BY puntaje DESC, fecha ASC
       LIMIT $2`,
      [idScoreboard, limite],
    );
    return { scoreboard: scoreboard.rows[0], scores: rows };
  },
};
