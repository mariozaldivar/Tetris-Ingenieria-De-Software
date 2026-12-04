import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db/db.js";
import { config } from "../config/index.js";

const SALT_ROUNDS = 12;

export async function register(req, res) {
  const { username, password } = req.body ?? {};

  if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return res
      .status(400)
      .json({
        error:
          "El username debe tener de 3 a 20 caracteres (letras, números o _)",
      });
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72
  ) {
    return res
      .status(400)
      .json({ error: "La contraseña debe tener de 8 a 72 caracteres" });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (username, password_hash)
       VALUES ($1, $2)
       RETURNING id, username, fecha_creacion`,
      [username, passwordHash],
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = unique_violation
    if (err.code === "23505") {
      return res.status(409).json({ error: "Ese username ya está en uso" });
    }
    throw err;
  }
}

export async function login(req, res) {
  const { username, password } = req.body ?? {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Faltan username o password" });
  }

  const { rows } = await pool.query(
    "SELECT id, username, password_hash FROM usuarios WHERE username = $1",
    [username],
  );
  const user = rows[0];

  // Mismo mensaje en ambos casos para no revelar qué usernames existen
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Credenciales inválidas" });
  }

  await pool.query("UPDATE usuarios SET ultimo_login = now() WHERE id = $1", [
    user.id,
  ]);

  const token = jwt.sign(
    { sub: user.id, username: user.username },
    config.jwt.secret,
    {
      expiresIn: config.jwt.expiresIn,
    },
  );

  return res.json({ token });
}

export async function me(req, res) {
  const { rows } = await pool.query(
    "SELECT id, username, fecha_creacion, ultimo_login FROM usuarios WHERE id = $1",
    [req.user.id],
  );

  // El token puede seguir vigente aunque el usuario ya se haya borrado
  if (!rows[0]) {
    return res.status(401).json({ error: "El usuario ya no existe" });
  }

  return res.json(rows[0]);
}
