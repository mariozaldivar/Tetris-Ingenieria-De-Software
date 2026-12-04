import express from "express";
import { join } from "node:path";
import { config } from "./config/index.js";
import { authRouter } from "./routes/auth.routes.js";
import { scoresRouter } from "./routes/scores.routes.js";
import { scoreboardsRouter } from "./routes/scoreboards.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { crearServidorPartidas } from "./controllers/game.controller.js";
import { puntajesRepository } from "./repositories/puntajes.repository.js";
import { crearRegistroPuntajes } from "./services/registroPuntajes.service.js";

const app = express();
const raiz = join(import.meta.dirname, "../..");

app.use(express.static(join(raiz, "frontend")));
app.use("/game-logic", express.static(join(raiz, "game-logic")));

app.use(express.json());

app.use("/auth", authRouter);
app.use("/scores", scoresRouter);
app.use("/scoreboards", scoreboardsRouter);

app.use(errorHandler);

const server = app.listen(config.port, (err) => {
  if (err) {
    throw err;
  }
  console.log(`Servidor escuchando en el puerto ${config.port}`);
});

const registroPuntajes = crearRegistroPuntajes(puntajesRepository);
crearServidorPartidas(server, registroPuntajes);
