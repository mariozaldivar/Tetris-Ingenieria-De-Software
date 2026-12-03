import express from "express";
import { config } from "./config/index.js";

const app = express();

app.get("/", (req, res) => {
  res.send("Hello world");
});

app.listen(config.port, () => {
  console.log(`Servidor escuchando en el puerto ${config.port}`);
});
