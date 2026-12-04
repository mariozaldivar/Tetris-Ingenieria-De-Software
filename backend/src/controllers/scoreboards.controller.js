import { pool } from "../db/db.js";
import { UUID_REGEX } from "../utils/validation.js";

function limpiarNombre(nombre) {
  const limpio = typeof nombre === "string" ? nombre.trim() : "";
  return limpio.length >= 1 && limpio.length <= 50 ? limpio : null;
}

export async function createScoreboard(req, res) {
  const nombre = limpiarNombre(req.body?.nombre);

  if (!nombre) {
    return res.status(400).json({ error: "El nombre debe tener de 1 a 50 caracteres" });
  }

  try {
    // El dueño sale del token (requireAuth), nunca del body
    const { rows } = await pool.query(
      `INSERT INTO scoreboards (id_user, nombre)
       VALUES ($1, $2)
       RETURNING id, nombre, fecha_creacion`,
      [req.user.id, nombre],
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    // 23503 = foreign_key_violation: el usuario del token ya no existe
    if (err.code === "23503") {
      return res.status(401).json({ error: "El usuario ya no existe" });
    }
    throw err;
  }
}

export async function renameScoreboard(req, res) {
  const { id } = req.params;
  const nombre = limpiarNombre(req.body?.nombre);

  if (!UUID_REGEX.test(id)) {
    return res.status(400).json({ error: "El id no es un UUID válido" });
  }
  if (!nombre) {
    return res.status(400).json({ error: "El nombre debe tener de 1 a 50 caracteres" });
  }

  // La condición id_user = dueño del token hace la verificación de pertenencia en la misma consulta
  const { rows } = await pool.query(
    `UPDATE scoreboards SET nombre = $1
     WHERE id = $2 AND id_user = $3
     RETURNING id, nombre, fecha_creacion`,
    [nombre, id, req.user.id],
  );

  // Mismo 404 si no existe o si es de otro usuario, para no revelar scoreboards ajenos
  if (!rows[0]) {
    return res.status(404).json({ error: "Scoreboard no encontrado" });
  }

  return res.json(rows[0]);
}
