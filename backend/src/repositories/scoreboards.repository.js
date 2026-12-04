import { pool } from "../db/db.js";

const FOREIGN_KEY_VIOLATION = "23503";

export const scoreboardsRepository = {
  async listarDeUsuario(idUser) {
    const resultado = await pool.query(
      `SELECT s.id, s.nombre, s.fecha_creacion, COUNT(p.id)::int AS total_puntajes
       FROM scoreboards s
       LEFT JOIN puntajes p ON p.id_scoreboard = s.id
       WHERE s.id_user = $1
       GROUP BY s.id
       ORDER BY s.fecha_creacion DESC`,
      [idUser],
    );
    return resultado.rows;
  },

  async crear(idUser, nombre) {
    try {
      const resultado = await pool.query(
        `INSERT INTO scoreboards (id_user, nombre)
         VALUES ($1, $2)
         RETURNING id, nombre, fecha_creacion`,
        [idUser, nombre],
      );
      return resultado.rows[0];
    } catch (err) {
      if (err.code === FOREIGN_KEY_VIOLATION) {
        return null;
      }
      throw err;
    }
  },

  async renombrar(id, idUser, nombre) {
    const resultado = await pool.query(
      `UPDATE scoreboards SET nombre = $1
       WHERE id = $2 AND id_user = $3
       RETURNING id, nombre, fecha_creacion`,
      [nombre, id, idUser],
    );

    if (resultado.rows.length === 0) {
      return null;
    }
    return resultado.rows[0];
  },
};
