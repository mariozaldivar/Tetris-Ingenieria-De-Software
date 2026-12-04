import { Router } from "express";
import { crearAuthController } from "../controllers/auth.controller.js";
import { usuariosRepository } from "../repositories/usuarios.repository.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const { register, login, me } = crearAuthController(usuariosRepository);

export const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.get("/me", requireAuth, me);
