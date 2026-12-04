import { describe, test, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  pedir,
  crearCuenta,
  ClientePartida,
  empezarPartida,
  jugarHastaPerder,
  mensajePieza,
  terminar,
  guardar,
  esperarMs,
} from "../helpers.js";

let marcador;
let cliente;

before(async () => {
  const host = await crearCuenta();
  const creado = await pedir("POST", "/scoreboards", { nombre: "Pruebas anti-cheat" }, host.token);
  marcador = creado.datos;
});

afterEach(() => {
  if (cliente) {
    cliente.cerrar();
  }
});

function motivosDe(veredicto) {
  const motivos = [];
  for (const discrepancia of veredicto.motivos) {
    motivos.push(discrepancia.motivo);
  }
  return motivos.join(" | ");
}

describe("WebSocket /ws: partida legítima", () => {
  test("el servidor manda la semilla, valida la partida y guarda su propio puntaje", async () => {
    cliente = await ClientePartida.conectar();
    const { game } = await empezarPartida(cliente, marcador.id);
    jugarHastaPerder(game);

    const veredicto = await terminar(cliente, game, game.score);
    assert.equal(veredicto.valida, true, motivosDe(veredicto));
    assert.equal(veredicto.puntaje, game.score);

    const guardado = await guardar(cliente, "Sofia");
    assert.equal(guardado.tipo, "guardado");
    assert.equal(guardado.puntaje, game.score);

    const leaderboard = await pedir("GET", `/scores?id=${marcador.id}`);
    assert.equal(leaderboard.datos.scores[0].nombre, "Sofia");
    assert.equal(leaderboard.datos.scores[0].puntaje, game.score);
  });

  test("el mismo puntaje no se puede guardar dos veces", async () => {
    cliente = await ClientePartida.conectar();
    const { game } = await empezarPartida(cliente, marcador.id);
    jugarHastaPerder(game);
    await terminar(cliente, game, game.score);

    await guardar(cliente, "Sofia");
    const repetido = await guardar(cliente, "Sofia");

    assert.equal(repetido.tipo, "error");
    assert.equal(repetido.mensaje, "El puntaje ya se guardó");
  });
});

describe("WebSocket /ws: intentos de trampa", () => {
  test("puntaje inventado: veredicto inválido y no se guarda", async () => {
    cliente = await ClientePartida.conectar();
    const { game } = await empezarPartida(cliente, marcador.id);
    jugarHastaPerder(game);

    const veredicto = await terminar(cliente, game, 999999);
    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /puntaje del cliente \(999999\) distinto al del servidor/);

    const guardado = await guardar(cliente, "Tramposo");
    assert.equal(guardado.tipo, "error");
    assert.equal(guardado.mensaje, "La partida no fue validada");

    const leaderboard = await pedir("GET", `/scores?id=${marcador.id}`);
    for (const puntaje of leaderboard.datos.scores) {
      assert.notEqual(puntaje.nombre, "Tramposo");
    }
  });

  test("pieza imposible: el veredicto es inválido aunque el puntaje coincida", async () => {
    cliente = await ClientePartida.conectar();
    const estado = await empezarPartida(cliente, marcador.id);
    const game = estado.game;

    // La pieza aparece de golpe 15 filas abajo, sin pasar por las de en medio
    game.currentTetromino.position.row = game.currentTetromino.position.row + 15;
    estado.seq = estado.seq + 1;
    cliente.enviar(mensajePieza(game, { falling: false, hold: false }, estado.seq));
    jugarHastaPerder(game);

    const veredicto = await terminar(cliente, game, game.score);
    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /movimiento imposible/);
  });

  test("reloj adelantado (speed hack): veredicto inválido", async () => {
    cliente = await ClientePartida.conectar();
    const estado = await empezarPartida(cliente, marcador.id);
    const game = estado.game;

    estado.desfaseReloj = 30000;
    game.moveTetrominoLeft();
    estado.desfaseReloj = 0;

    jugarHastaPerder(game);
    const veredicto = await terminar(cliente, game, game.score);

    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /reloj del cliente va adelantado/);
  });

  test("dejar de mandar health checks invalida la partida", { timeout: 15000 }, async () => {
    cliente = await ClientePartida.conectar();
    const { game } = await empezarPartida(cliente, marcador.id);

    await esperarMs(6500);
    jugarHastaPerder(game);

    const veredicto = await terminar(cliente, game, game.score);
    assert.equal(veredicto.valida, false);
    assert.match(motivosDe(veredicto), /dejaron de llegar health checks/);
  });

  test("una partida sin marcador se valida pero no se guarda en el servidor", async () => {
    cliente = await ClientePartida.conectar();
    const { game } = await empezarPartida(cliente, null);
    jugarHastaPerder(game);

    const veredicto = await terminar(cliente, game, game.score);
    assert.equal(veredicto.valida, true, motivosDe(veredicto));

    const guardado = await guardar(cliente, "Local");
    assert.equal(guardado.mensaje, "La partida no es de un scoreboard");
  });
});
