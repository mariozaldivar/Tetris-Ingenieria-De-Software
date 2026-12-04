import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";

const SALT_ROUNDS = 12;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const crearAuthController = (usuarios) => {
  const register = async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== "string" || !USERNAME_REGEX.test(username)) {
      res.status(400);
      throw new Error("El username debe tener de 3 a 20 caracteres (letras, números o _)");
    }

    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
      res.status(400);
      throw new Error("La contraseña debe tener de 8 a 72 caracteres");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const usuario = await usuarios.crear(username, passwordHash);

    if (!usuario) {
      res.status(409);
      throw new Error("Ese username ya está en uso");
    }

    res.status(201).json(usuario);
  };

  const login = async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== "string" || typeof password !== "string") {
      res.status(400);
      throw new Error("Faltan username o password");
    }

    const usuario = await usuarios.buscarPorUsername(username);

    let passwordCorrecto = false;
    if (usuario) {
      passwordCorrecto = await bcrypt.compare(password, usuario.password_hash);
    }

    // Mismo mensaje en ambos casos para no revelar qué usernames existen
    if (!passwordCorrecto) {
      res.status(401);
      throw new Error("Credenciales inválidas");
    }

    await usuarios.registrarLogin(usuario.id);

    res.status(200).json({ token: generarToken(usuario) });
  };

  const me = async (req, res) => {
    const usuario = await usuarios.buscarPorId(req.user.id);

    if (!usuario) {
      res.status(401);
      throw new Error("El usuario ya no existe");
    }

    res.status(200).json(usuario);
  };

  return { register, login, me };
};

const generarToken = (usuario) => {
  const payload = {
    sub: usuario.id,
    username: usuario.username,
  };

  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};
