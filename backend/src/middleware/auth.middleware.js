import jwt from "jsonwebtoken";
import { config } from "../config/index.js";

export function requireAuth(req, res, next) {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Falta el token de autenticación" });
  }

  try {
    // Fijar el algoritmo evita que un token firmado con otro (p. ej. "none") sea aceptado
    const payload = jwt.verify(token, config.jwt.secret, {
      algorithms: ["HS256"],
    });
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido o expirado" });
  }
}
