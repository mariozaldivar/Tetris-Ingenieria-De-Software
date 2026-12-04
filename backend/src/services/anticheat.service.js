import { randomInt } from "node:crypto";
import { Game } from "../../../game-logic/game.js";
import { TetrominoTypes } from "../../../game-logic/tetromino.js";
import { fallInterval, SOFT_DROP_POINTS } from "../../../game-logic/score.js";

// Tolerancias, en milisegundos
const MARGEN_RELOJ_ADELANTADO = 250;
const MARGEN_LATENCIA = 3000;
const MARGEN_GRAVEDAD = 25;
const MARGEN_PIEZA_QUIETA = 2000;

const formasPorId = {};
for (const tipo of Object.values(TetrominoTypes)) {
  formasPorId[tipo.id] = tipo.shapes;
}

export const crearSesion = (idScoreboard, tiempoCliente, ahora = Date.now()) => {
  const seed = randomInt(2 ** 32);
  const game = new Game(null, 20, 10, 0, 0, null, null);
  game.reset(seed);

  return {
    seed,
    idScoreboard,
    game,
    seq: 0,
    discrepancias: [],
    inicioCliente: tiempoCliente,
    inicioServidor: ahora,
    ultimaGravedadCliente: tiempoCliente,
    ultimaGravedadServidor: ahora,
    terminada: false,
    guardada: false,
  };
};

const estadoPieza = (tetromino) => {
  return {
    id: tetromino.id,
    rotation: tetromino.rotation,
    row: tetromino.position.row,
    column: tetromino.position.column,
  };
};

const mismaPieza = (a, b) => {
  return a.id === b.id && a.rotation === b.rotation && a.row === b.row && a.column === b.column;
};

const cabe = (game, pieza) => {
  const formas = formasPorId[pieza.id];
  if (!formas) {
    return false;
  }

  const forma = formas[pieza.rotation];
  if (!forma) {
    return false;
  }

  for (const celda of forma) {
    const fila = pieza.row + celda.row;
    const columna = pieza.column + celda.column;
    if (!game.boardTetris.isEmpty(fila, columna)) {
      return false;
    }
  }
  return true;
};

const puedeBajar = (game) => {
  const pieza = estadoPieza(game.currentTetromino);
  pieza.row = pieza.row + 1;
  return cabe(game, pieza);
};

// La misma pieza cambió de lugar: tuvo que moverse una casilla o girar un paso
const clasificarMovimiento = (game, mensaje) => {
  const actual = estadoPieza(game.currentTetromino);
  const reportada = mensaje.pieza;

  if (reportada.id !== actual.id) {
    return null;
  }
  if (!cabe(game, reportada)) {
    return null;
  }

  const filas = reportada.row - actual.row;
  const columnas = reportada.column - actual.column;
  const mismaRotacion = reportada.rotation === actual.rotation;
  const mismaPosicion = filas === 0 && columnas === 0;

  const totalRotaciones = formasPorId[actual.id].length;
  const rotacionCW = (actual.rotation + 1) % totalRotaciones;
  const rotacionCCW = (actual.rotation + totalRotaciones - 1) % totalRotaciones;

  if (mismaRotacion && filas === 0 && columnas === -1) {
    return "izquierda";
  }
  if (mismaRotacion && filas === 0 && columnas === 1) {
    return "derecha";
  }
  if (mismaRotacion && filas === 1 && columnas === 0) {
    if (mensaje.falling) {
      return "gravedad";
    }
    return "softDrop";
  }
  if (mismaPosicion && reportada.rotation === rotacionCW) {
    return "rotarCW";
  }
  if (mismaPosicion && reportada.rotation === rotacionCCW) {
    return "rotarCCW";
  }
  return null;
};

// Salió la siguiente pieza: por un hold, porque la anterior se fijó, o por un hard drop
const clasificarPiezaNueva = (game, mensaje) => {
  if (mensaje.hold) {
    return "hold";
  }

  // Hard-drop checker: si todavía podía bajar, solo un hard drop explica la pieza nueva
  if (puedeBajar(game)) {
    if (mensaje.falling) {
      return null;
    }
    return "hardDrop";
  }

  return "fijado";
};

export const clasificar = (game, mensaje) => {
  if (mensaje.n === game.pieceNumber) {
    return clasificarMovimiento(game, mensaje);
  }
  if (mensaje.n === game.pieceNumber + 1) {
    return clasificarPiezaNueva(game, mensaje);
  }
  return null;
};

const piezaEsperada = (game, transicion) => {
  let tetromino = game.tetrominosBag.getThreeNextTetrominos()[0];
  if (transicion === "hold" && game.hold.tetromino) {
    tetromino = game.hold.tetromino;
  }

  return {
    id: tetromino.id,
    rotation: 0,
    row: tetromino.initPosition.row,
    column: tetromino.initPosition.column,
  };
};

const esGravedad = (contexto) => {
  if (contexto.transicion === "gravedad") {
    return true;
  }
  return contexto.transicion === "fijado" && contexto.falling;
};

// Cada chequeo recibe (sesion, contexto) y regresa el motivo si detecta una trampa, o null.
// contexto = mensaje del cliente + { transicion, recibido }. Solo leen la sesión, no la modifican.

const secuencia = (sesion, contexto) => {
  if (contexto.tipo !== "pieza") {
    return null;
  }

  const esperado = sesion.seq + 1;
  if (contexto.seq === esperado) {
    return null;
  }
  return `mensaje fuera de orden (esperaba ${esperado}, llegó ${contexto.seq})`;
};

const movimientoPosible = (sesion, contexto) => {
  if (contexto.tipo !== "pieza") {
    return null;
  }

  if (contexto.transicion) {
    return null;
  }
  return "movimiento imposible para la pieza actual";
};

const piezaNuevaCorrecta = (sesion, contexto) => {
  const transicionesConPiezaNueva = ["hold", "hardDrop", "fijado"];
  if (!transicionesConPiezaNueva.includes(contexto.transicion)) {
    return null;
  }

  if (contexto.transicion === "hold" && !sesion.game.canHold) {
    return "más de un hold para la misma pieza";
  }

  const esperada = piezaEsperada(sesion.game, contexto.transicion);
  if (mismaPieza(esperada, contexto.pieza)) {
    return null;
  }
  return "la pieza nueva no es la que tocaba";
};

const relojDelCliente = (sesion, contexto) => {
  if (typeof contexto.tiempo !== "number") {
    return "mensaje sin tiempo";
  }

  const transcurridoCliente = contexto.tiempo - sesion.inicioCliente;
  const transcurridoServidor = contexto.recibido - sesion.inicioServidor;

  if (transcurridoCliente > transcurridoServidor + MARGEN_RELOJ_ADELANTADO) {
    return "el reloj del cliente va adelantado";
  }
  if (transcurridoServidor - transcurridoCliente > MARGEN_LATENCIA) {
    return "el reloj del cliente va atrasado";
  }
  return null;
};

const gravedadNoMasRapida = (sesion, contexto) => {
  if (!esGravedad(contexto)) {
    return null;
  }

  const minimo = fallInterval(sesion.game.level) - MARGEN_GRAVEDAD;
  const intervalo = contexto.tiempo - sesion.ultimaGravedadCliente;

  if (intervalo >= minimo) {
    return null;
  }
  return `la pieza cayó por gravedad demasiado rápido (${Math.round(intervalo)} ms)`;
};

const piezaNoSeQuedaQuieta = (sesion, contexto) => {
  if (contexto.tipo === "fin") {
    return null;
  }
  if (contexto.tipo === "health" && contexto.pausada) {
    return null;
  }

  const maximo = fallInterval(sesion.game.level) + MARGEN_PIEZA_QUIETA;
  const quieta = contexto.recibido - sesion.ultimaGravedadServidor;

  if (quieta <= maximo) {
    return null;
  }
  return `la pieza dejó de caer durante ${Math.round(quieta)} ms`;
};

const juegoTerminado = (sesion, contexto) => {
  if (contexto.tipo !== "fin" || contexto.abandono) {
    return null;
  }

  if (sesion.game.ending) {
    return null;
  }
  return "el juego no terminó en el servidor";
};

const puntajeCoincide = (sesion, contexto) => {
  if (contexto.tipo !== "fin") {
    return null;
  }

  const puntajeServidor = sesion.game.score;
  if (contexto.puntaje === puntajeServidor) {
    return null;
  }
  return `puntaje del cliente (${contexto.puntaje}) distinto al del servidor (${puntajeServidor})`;
};

export const chequeos = [
  secuencia,
  movimientoPosible,
  piezaNuevaCorrecta,
  relojDelCliente,
  gravedadNoMasRapida,
  piezaNoSeQuedaQuieta,
  juegoTerminado,
  puntajeCoincide,
];

export const aplicarChequeos = (sesion, contexto) => {
  const motivos = [];
  for (const chequeo of chequeos) {
    const motivo = chequeo(sesion, contexto);
    if (motivo) {
      motivos.push(motivo);
    }
  }

  let seq = sesion.seq;
  if (typeof contexto.seq === "number") {
    seq = contexto.seq;
  }

  for (const motivo of motivos) {
    sesion.discrepancias.push({ seq, motivo });
  }
  return motivos;
};

// Ante un movimiento imposible se adopta la posición reportada para seguir validando lo que sigue
const adoptarPosicionReportada = (game, contexto) => {
  const tetromino = game.currentTetromino;
  if (contexto.n !== game.pieceNumber || contexto.pieza.id !== tetromino.id) {
    return;
  }

  tetromino.rotation = contexto.pieza.rotation;
  tetromino.position.row = contexto.pieza.row;
  tetromino.position.column = contexto.pieza.column;
};

const aplicarTransicion = (sesion, contexto) => {
  const game = sesion.game;

  switch (contexto.transicion) {
    case "izquierda":
      game.moveTetrominoLeft();
      break;
    case "derecha":
      game.moveTetrominoRight();
      break;
    case "rotarCW":
      game.rotationTetrominoCW();
      break;
    case "rotarCCW":
      game.rotationTetrominoCCW();
      break;
    case "softDrop":
      if (game.moveTetrominoDown()) {
        game.score = game.score + SOFT_DROP_POINTS;
      }
      break;
    case "gravedad":
      game.autoMoveTetrominoDown();
      break;
    case "fijado":
      game.placeTetromino();
      break;
    case "hardDrop":
      game.dropBlock();
      break;
    case "hold":
      game.holdTetromino();
      break;
    default:
      adoptarPosicionReportada(game, contexto);
  }

  if (esGravedad(contexto)) {
    sesion.ultimaGravedadCliente = contexto.tiempo;
    sesion.ultimaGravedadServidor = contexto.recibido;
  }
};

export const procesarMensaje = (sesion, mensaje, recibido = Date.now()) => {
  const contexto = { ...mensaje, recibido };

  if (mensaje.tipo === "pieza") {
    contexto.transicion = clasificar(sesion.game, mensaje);
  }

  // En pausa la pieza no cae: el conteo de pieza quieta empieza de nuevo al reanudar
  if (mensaje.tipo === "health" && mensaje.pausada) {
    sesion.ultimaGravedadServidor = recibido;
  }

  const motivos = aplicarChequeos(sesion, contexto);

  if (mensaje.tipo === "pieza") {
    aplicarTransicion(sesion, contexto);
    sesion.seq = mensaje.seq;
  }

  let transicion = null;
  if (contexto.transicion) {
    transicion = contexto.transicion;
  }
  return { transicion, motivos };
};

export const terminarPartida = (sesion, mensaje, recibido = Date.now()) => {
  const game = sesion.game;

  // La pieza que causó el game over todavía no se ha fijado en el servidor
  if (!mensaje.abandono) {
    if (puedeBajar(game)) {
      game.dropBlock();
    } else {
      game.placeTetromino();
    }
    clearTimeout(game.endTimer);
  }

  aplicarChequeos(sesion, { ...mensaje, recibido });
  sesion.terminada = true;
  return veredicto(sesion);
};

export const veredicto = (sesion) => {
  return {
    valida: sesion.discrepancias.length === 0,
    puntaje: sesion.game.score,
    motivos: sesion.discrepancias,
  };
};
