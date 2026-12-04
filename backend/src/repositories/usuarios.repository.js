import { pool } from "../db/db.js";

// Implementación en Postgres del almacenamiento de usuarios
export const usuariosRepository = {
  // Regresa el usuario creado, o null si el username ya está en uso
  async crear(username, passwordHash) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO usuarios (username, password_hash)
         VALUES ($1, $2)
         RETURNING id, username, fecha_creacion`,
        [username, passwordHash],
      );
      return rows[0];
    } catch (err) {
      // 23505 = unique_violation
      if (err.code === "23505") return null;
      throw err;
    }
  },

  // Incluye password_hash: solo para verificar el login, nunca para responderlo
  async buscarPorUsername(username) {
    const { rows } = await pool.query(
      "SELECT id, username, password_hash FROM usuarios WHERE username = $1",
      [username],
    );
    return rows[0] ?? null;
  },

  async buscarPorId(id) {
    const { rows } = await pool.query(
      "SELECT id, username, fecha_creacion, ultimo_login FROM usuarios WHERE id = $1",
      [id],
    );
    return rows[0] ?? null;
  },

  async registrarLogin(id) {
    await pool.query("UPDATE usuarios SET ultimo_login = now() WHERE id = $1", [id]);
  },
};
