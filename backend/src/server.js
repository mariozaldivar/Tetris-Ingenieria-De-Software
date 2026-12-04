import express from "express";
import { join } from "node:path";
import { config } from "./config/index.js";
import { authRouter } from "./routes/auth.routes.js";
import { scoresRouter } from "./routes/scores.routes.js";
import { scoreboardsRouter } from "./routes/scoreboards.routes.js";

const app = express();
const root = join(import.meta.dirname, "../..");

app.use(express.static(join(root, "frontend")));
app.use("/game-logic", express.static(join(root, "game-logic")));

app.use(express.json());

app.use("/auth", authRouter);
app.use("/scores", scoresRouter);
app.use("/scoreboards", scoreboardsRouter);

// Express 5 envía aquí los errores de los controladores async
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? "Error interno del servidor" : err.message });
});

// En Express 5 el callback también recibe el error (p. ej. puerto ocupado)
app.listen(config.port, (err) => {
  if (err) throw err;
  console.log(`Servidor escuchando en el puerto ${config.port}`);
});
