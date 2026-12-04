import { pool } from "../db/db.js";

const UNIQUE_VIOLATION = "23505";

export const usuariosRepository = {
  async crear(username, passwordHash) {
    try {
      const resultado = await pool.query(
        `INSERT INTO usuarios (username, password_hash)
         VALUES ($1, $2)
         RETURNING id, username, fecha_creacion`,
        [username, passwordHash],
      );
      return resultado.rows[0];
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        return null;
      }
      throw err;
    }
  },

  // Incluye password_hash: solo para verificar el login, nunca para responderlo
  async buscarPorUsername(username) {
    const resultado = await pool.query(
      "SELECT id, username, password_hash FROM usuarios WHERE username = $1",
      [username],
    );

    if (resultado.rows.length === 0) {
      return null;
    }
    return resultado.rows[0];
  },

  async buscarPorId(id) {
    const resultado = await pool.query(
      "SELECT id, username, fecha_creacion, ultimo_login FROM usuarios WHERE id = $1",
      [id],
    );

    if (resultado.rows.length === 0) {
      return null;
    }
    return resultado.rows[0];
  },

  async registrarLogin(id) {
    await pool.query("UPDATE usuarios SET ultimo_login = now() WHERE id = $1", [id]);
  },
};
