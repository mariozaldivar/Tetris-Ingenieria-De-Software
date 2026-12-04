import jwt from "jsonwebtoken";
import { config } from "../config/index.js";

export const requireAuth = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("Falta el token de autenticación");
  }

  const token = authorization.split(" ")[1];

  let payload;
  try {
    // Fijar el algoritmo evita que se acepte un token firmado con otro (por ejemplo "none")
    payload = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    res.status(401);
    throw new Error("Token inválido o expirado");
  }

  req.user = {
    id: payload.sub,
    username: payload.username,
  };

  next();
};
