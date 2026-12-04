import { Game } from "../../game-logic/game.js";
import { SOFT_DROP_POINTS } from "../../game-logic/score.js";

export const URL_BASE = process.env.URL_BASE || "http://localhost:3999";

export async function pedir(metodo, ruta, cuerpo, token) {
  const opciones = { method: metodo, headers: {} };

  if (cuerpo !== undefined) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(cuerpo);
  }
  if (token) {
    opciones.headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(URL_BASE + ruta, opciones);
  const texto = await respuesta.text();

  let datos = texto;
  const tipo = respuesta.headers.get("content-type") || "";
  if (tipo.includes("application/json")) {
    datos = JSON.parse(texto);
  }
  return { status: respuesta.status, datos };
}

export function nombreUnico(prefijo) {
  const sufijo = Math.random().toString(36).slice(2, 8);
  return `${prefijo}_${sufijo}`;
}

export async function crearCuenta() {
  const username = nombreUnico("host");
  const password = "contrasena-segura";

  await pedir("POST", "/auth/register", { username, password });
  const login = await pedir("POST", "/auth/login", { username, password });

  return { username, password, token: login.datos.token };
}

export function crearGameSinCanvas() {
  return new Game(null, 20, 10, 0, 0, null, null);
}

// Cliente WebSocket con una cola: recibir() regresa el siguiente mensaje del tipo pedido
export class ClientePartida {
  constructor(socket) {
    this.socket = socket;
    this.recibidos = [];
    this.esperando = null;

    socket.addEventListener("message", (evt) => {
      this.recibidos.push(JSON.parse(evt.data));
      this.revisarCola();
    });
  }

  static conectar() {
    const urlWs = URL_BASE.replace("http", "ws") + "/ws";
    const socket = new WebSocket(urlWs);

    return new Promise((resolve, reject) => {
      socket.addEventListener("open", () => {
        resolve(new ClientePartida(socket));
      });
      socket.addEventListener("error", reject);
    });
  }

  enviar(mensaje) {
    this.socket.send(JSON.stringify(mensaje));
  }

  revisarCola() {
    if (!this.esperando) {
      return;
    }

    const indice = this.recibidos.findIndex(this.esperando.coincide);
    if (indice === -1) {
      return;
    }

    const mensaje = this.recibidos.splice(indice, 1)[0];
    const esperando = this.esperando;
    this.esperando = null;
    clearTimeout(esperando.timer);
    esperando.resolve(mensaje);
  }

  recibir(tipos) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.esperando = null;
        reject(new Error(`No llegó ningún mensaje de tipo ${tipos.join(" o ")}`));
      }, 3000);

      this.esperando = {
        coincide: (mensaje) => tipos.includes(mensaje.tipo),
        resolve,
        timer,
      };
      this.revisarCola();
    });
  }

  cerrar() {
    this.socket.close();
  }
}

// Mismo formato que manda frontend/antiCheatClient.js
export function mensajePieza(game, cambio, seq) {
  const tetromino = game.currentTetromino;
  return {
    tipo: "pieza",
    seq,
    tiempo: Date.now(),
    falling: cambio.falling,
    hold: cambio.hold,
    n: game.pieceNumber,
    pieza: {
      id: tetromino.id,
      rotation: tetromino.rotation,
      row: tetromino.position.row,
      column: tetromino.position.column,
    },
  };
}

export async function empezarPartida(cliente, idScoreboard) {
  cliente.enviar({ tipo: "startGame", idScoreboard, tiempo: Date.now() });
  const semilla = await cliente.recibir(["semilla"]);

  const game = crearGameSinCanvas();
  // desfaseReloj simula un cliente con el reloj alterado (speed hack)
  const estado = { game, seq: 0, desfaseReloj: 0 };

  game.onPieceChange = (cambio) => {
    estado.seq = estado.seq + 1;
    const mensaje = mensajePieza(game, cambio, estado.seq);
    mensaje.tiempo = mensaje.tiempo + estado.desfaseReloj;
    cliente.enviar(mensaje);
  };
  game.reset(semilla.seed);

  return estado;
}

// Juega como lo haría una persona: gira, mueve, a veces guarda la pieza y la deja caer, hasta perder
export function jugarHastaPerder(game) {
  let pieza = 0;

  while (!game.ending) {
    if (pieza % 5 === 2) {
      game.holdTetromino();
    }

    const giros = pieza % 4;
    for (let i = 0; i < giros; i++) {
      game.rotationTetrominoCW();
    }

    const desplazamiento = (pieza % 9) - 4;
    for (let i = 0; i < Math.abs(desplazamiento); i++) {
      if (desplazamiento < 0) {
        game.moveTetrominoLeft();
      } else {
        game.moveTetrominoRight();
      }
    }

    // Soft drop de una casilla, sumando el punto igual que game.update() en el navegador
    if (game.moveTetrominoDown()) {
      game.score = game.score + SOFT_DROP_POINTS;
    }
    game.dropBlock();
    pieza = pieza + 1;
  }

  clearTimeout(game.endTimer);
}

export async function terminar(cliente, game, puntaje) {
  cliente.enviar({ tipo: "fin", tiempo: Date.now(), abandono: !game.ending, puntaje });
  return cliente.recibir(["veredicto"]);
}

export async function guardar(cliente, nombre) {
  cliente.enviar({ tipo: "guardar", nombre });
  return cliente.recibir(["guardado", "error"]);
}

export function esperarMs(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
