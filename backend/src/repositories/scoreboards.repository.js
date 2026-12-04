import { pool } from "../db/db.js";

// Implementación en Postgres del almacenamiento de scoreboards
export const scoreboardsRepository = {
  async listarDeUsuario(idUser) {
    const { rows } = await pool.query(
      `SELECT s.id, s.nombre, s.fecha_creacion, COUNT(p.id)::int AS total_puntajes
       FROM scoreboards s
       LEFT JOIN puntajes p ON p.id_scoreboard = s.id
       WHERE s.id_user = $1
       GROUP BY s.id
       ORDER BY s.fecha_creacion DESC`,
      [idUser],
    );
    return rows;
  },

  // Regresa el scoreboard creado, o null si el usuario ya no existe
  async crear(idUser, nombre) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO scoreboards (id_user, nombre)
         VALUES ($1, $2)
         RETURNING id, nombre, fecha_creacion`,
        [idUser, nombre],
      );
      return rows[0];
    } catch (err) {
      // 23503 = foreign_key_violation
      if (err.code === "23503") return null;
      throw err;
    }
  },

  // Regresa null si no existe o si no es de ese usuario: la pertenencia se verifica en la misma consulta
  async renombrar(id, idUser, nombre) {
    const { rows } = await pool.query(
      `UPDATE scoreboards SET nombre = $1
       WHERE id = $2 AND id_user = $3
       RETURNING id, nombre, fecha_creacion`,
      [nombre, id, idUser],
    );
    return rows[0] ?? null;
  },
};
