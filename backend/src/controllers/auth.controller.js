import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";

const SALT_ROUNDS = 12;

export function crearAuthController(usuarios) {
  async function register(req, res) {
    const { username, password } = req.body ?? {};

    if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return res
        .status(400)
        .json({ error: "El username debe tener de 3 a 20 caracteres (letras, números o _)" });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
      return res.status(400).json({ error: "La contraseña debe tener de 8 a 72 caracteres" });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const creado = await usuarios.crear(username, passwordHash);
    if (!creado) {
      return res.status(409).json({ error: "Ese username ya está en uso" });
    }
    return res.status(201).json(creado);
  }

  async function login(req, res) {
    const { username, password } = req.body ?? {};

    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Faltan username o password" });
    }

    const user = await usuarios.buscarPorUsername(username);

    // Mismo mensaje en ambos casos para no revelar qué usernames existen
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    await usuarios.registrarLogin(user.id);

    const token = jwt.sign({ sub: user.id, username: user.username }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
    return res.json({ token });
  }

  async function me(req, res) {
    const user = await usuarios.buscarPorId(req.user.id);

    // El token puede seguir vigente aunque el usuario ya se haya borrado
    if (!user) {
      return res.status(401).json({ error: "El usuario ya no existe" });
    }
    return res.json(user);
  }

  return { register, login, me };
}
