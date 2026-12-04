import { pool } from "../db/db.js";

const FOREIGN_KEY_VIOLATION = "23503";

export const puntajesRepository = {
  async guardarPuntaje({ idScoreboard, nombre, puntaje }) {
    try {
      const resultado = await pool.query(
        `INSERT INTO puntajes (id_scoreboard, nombre, puntaje)
         VALUES ($1, $2, $3)
         RETURNING id, id_scoreboard, nombre, puntaje, fecha`,
        [idScoreboard, nombre, puntaje],
      );
      return resultado.rows[0];
    } catch (err) {
      if (err.code === FOREIGN_KEY_VIOLATION) {
        return null;
      }
      throw err;
    }
  },

  async obtenerPuntajes(idScoreboard, limite) {
    const scoreboards = await pool.query(
      "SELECT id, nombre FROM scoreboards WHERE id = $1",
      [idScoreboard],
    );

    if (scoreboards.rows.length === 0) {
      return null;
    }

    const puntajes = await pool.query(
      `SELECT nombre, puntaje, fecha FROM puntajes
       WHERE id_scoreboard = $1
       ORDER BY puntaje DESC, fecha ASC
       LIMIT $2`,
      [idScoreboard, limite],
    );

    return {
      scoreboard: scoreboards.rows[0],
      scores: puntajes.rows,
    };
  },
};
