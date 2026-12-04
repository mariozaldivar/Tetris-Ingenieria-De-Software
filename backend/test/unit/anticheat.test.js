import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { crearSesion, procesarMensaje, terminarPartida, chequeos } from "../../src/services/anticheat.service.js";
import { crearGameSinCanvas, mensajePieza, jugarHastaPerder } from "../helpers.js";

// Partida local: cada cambio de pieza del cliente pasa directo al anti-cheat, sin red
function nuevaPartida() {
  const sesion = crearSesion(null, Date.now());
  const cliente = crearGameSinCanvas();
  const estado = { sesion, cliente, seq: 0 };

  cliente.onPieceChange = (cambio) => {
    estado.seq = estado.seq + 1;
    procesarMensaje(sesion, mensajePieza(cliente, cambio, estado.seq));
  };
  cliente.reset(sesion.seed);
  return estado;
}

function enviarManual(estado, cambios) {
  const mensaje = mensajePieza(estado.cliente, { falling: false, hold: false }, estado.seq + 1);
  Object.assign(mensaje, cambios);
  if (cambios.pieza) {
    mensaje.pieza = Object.assign({}, mensajePieza(estado.cliente, {}, 0).pieza, cambios.pieza);
  }
  estado.seq = estado.seq + 1;
  return procesarMensaje(estado.sesion, mensaje);
}

function finDePartida(estado, puntaje) {
  return terminarPartida(estado.sesion, {
    tipo: "fin",
    tiempo: Date.now(),
    abandono: !estado.cliente.ending,
    puntaje,
  });
}

function motivosDe(veredicto) {
  const motivos = [];
  for (const discrepancia of veredicto.motivos) {
    motivos.push(discrepancia.motivo);
  }
  return motivos.join(" | ");
}

describe("Lógica del juego determinista", () => {
  test("la misma semilla produce la misma secuencia de piezas", () => {
    const a = crearGameSinCanvas();
    const b = crearGameSinCanvas();
    a.reset(12345);
    b.reset(12345);

    for (let i = 0; i < 50; i++) {
      assert.equal(a.currentTetromino.id, b.currentTetromino.id);
      a.dropBlock();
      b.dropBlock();
      if (a.ending) {
        a.reset(12345);
        b.reset(12345);
      }
    }
    clearTimeout(a.endTimer);
    clearTimeout(b.endTimer);
  });

  test("el anti-cheat tiene 8 chequeos independientes", () => {
    assert.equal(chequeos.length, 8);
  });
});

describe("Anti-cheat: partida legítima", () => {
  test("una partida completa jugada honestamente es válida", () => {
    const estado = nuevaPartida();
    jugarHastaPerder(estado.cliente);

    const veredicto = finDePartida(estado, estado.cliente.score);

    assert.equal(veredicto.valida, true, motivosDe(veredicto));
    assert.equal(veredicto.puntaje, estado.cliente.score);
    assert.ok(veredicto.puntaje > 0);
  });

  test("el puntaje del veredicto es el del servidor, no el del cliente", () => {
    const estado = nuevaPartida();
    jugarHastaPerder(estado.cliente);

    const veredicto = finDePartida(estado, 999999);

    assert.equal(veredicto.puntaje, estado.sesion.game.score);
    assert.notEqual(veredicto.puntaje, 999999);
  });
});

describe("Anti-cheat: partidas manipuladas", () => {
  test("puntaje inventado", () => {
    const estado = nuevaPartida();
    jugarHastaPerder(estado.cliente);

    const veredicto = finDePartida(estado, estado.cliente.score + 5000);

    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /puntaje del cliente .* distinto al del servidor/);
  });

  test("pieza teletransportada (movimiento imposible)", () => {
    const estado = nuevaPartida();
    const actual = estado.cliente.currentTetromino.position;

    const resultado = enviarManual(estado, { pieza: { row: actual.row + 10 } });

    assert.match(resultado.motivos.join(), /movimiento imposible/);
  });

  test("pieza nueva que no es la que tocaba", () => {
    const estado = nuevaPartida();
    estado.cliente.dropBlock();
    const siguiente = estado.cliente.tetrominosBag.getThreeNextTetrominos()[0];

    let otraPieza = 1;
    if (siguiente.id === 1) {
      otraPieza = 2;
    }
    const resultado = enviarManual(estado, { n: estado.cliente.pieceNumber + 1, pieza: { id: otraPieza } });

    assert.match(resultado.motivos.join(), /la pieza nueva no es la que tocaba/);
  });

  test("más de un hold para la misma pieza", () => {
    const estado = nuevaPartida();
    estado.cliente.holdTetromino();

    const resultado = enviarManual(estado, { hold: true, n: estado.cliente.pieceNumber + 1 });

    assert.match(resultado.motivos.join(), /más de un hold/);
  });

  test("reloj del cliente adelantado (speed hack)", () => {
    const estado = nuevaPartida();
    estado.cliente.moveTetrominoDown();

    const resultado = enviarManual(estado, { tiempo: Date.now() + 10000 });

    assert.match(resultado.motivos.join(), /reloj del cliente va adelantado/);
  });

  test("gravedad más rápida de lo que permite el nivel", () => {
    const estado = nuevaPartida();
    const actual = estado.cliente.currentTetromino.position;

    const resultado = enviarManual(estado, { falling: true, pieza: { row: actual.row + 1 } });

    assert.match(resultado.motivos.join(), /cayó por gravedad demasiado rápido/);
  });

  test("pieza que deja de caer (gravedad congelada)", () => {
    const estado = nuevaPartida();
    const health = { tipo: "health", tiempo: Date.now(), pausada: false };

    const resultado = procesarMensaje(estado.sesion, health, Date.now() + 10000);

    assert.match(resultado.motivos.join(), /la pieza dejó de caer/);
  });

  test("mensajes fuera de orden", () => {
    const estado = nuevaPartida();
    estado.seq = estado.seq + 3;

    const resultado = enviarManual(estado, {});

    assert.match(resultado.motivos.join(), /mensaje fuera de orden/);
  });

  test("declarar game over sin haber perdido", () => {
    const estado = nuevaPartida();
    estado.cliente.dropBlock();

    const veredicto = terminarPartida(estado.sesion, { tipo: "fin", tiempo: Date.now(), abandono: false, puntaje: estado.cliente.score });

    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /el juego no terminó en el servidor/);
  });
});
