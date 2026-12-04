import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { crearRegistroPuntajes } from "../../src/services/registroPuntajes.service.js";
import { crearScoreboardsController } from "../../src/controllers/scoreboards.controller.js";
import { crearScoresController } from "../../src/controllers/scores.controller.js";
import { esUuid, limpiarTexto } from "../../src/utils/validation.js";

const ID_SCOREBOARD = "3f2c8a1e-6b4d-4c9a-9e1f-2a7b5c8d0e11";

// Repositorios falsos: sustituyen a Postgres gracias a la inversión de dependencias
function repositorioPuntajesFalso() {
  return {
    guardados: [],
    async guardarPuntaje(puntaje) {
      if (puntaje.idScoreboard !== ID_SCOREBOARD) {
        return null;
      }
      this.guardados.push(puntaje);
      return puntaje;
    },
    async obtenerPuntajes(idScoreboard) {
      if (idScoreboard !== ID_SCOREBOARD) {
        return null;
      }
      return { scoreboard: { id: idScoreboard, nombre: "Prueba" }, scores: this.guardados };
    },
  };
}

function respuestaFalsa() {
  return {
    statusCode: 200,
    cuerpo: null,
    status(codigo) {
      this.statusCode = codigo;
      return this;
    },
    json(cuerpo) {
      this.cuerpo = cuerpo;
      return this;
    },
  };
}

describe("Registro de puntajes (repositorio falso)", () => {
  test("guarda una partida validada con el puntaje del veredicto", async () => {
    const repositorio = repositorioPuntajesFalso();
    const registro = crearRegistroPuntajes(repositorio);

    const resultado = await registro.registrar({
      idScoreboard: ID_SCOREBOARD,
      nombre: "  Sofia  ",
      veredicto: { valida: true, puntaje: 1200 },
    });

    assert.deepEqual(resultado.guardado, { idScoreboard: ID_SCOREBOARD, nombre: "Sofia", puntaje: 1200 });
    assert.equal(repositorio.guardados.length, 1);
  });

  test("rechaza una partida que el anti-cheat no validó", async () => {
    const repositorio = repositorioPuntajesFalso();
    const registro = crearRegistroPuntajes(repositorio);

    const resultado = await registro.registrar({
      idScoreboard: ID_SCOREBOARD,
      nombre: "Diego",
      veredicto: { valida: false, puntaje: 999999 },
    });

    assert.equal(resultado.error, "La partida no fue validada");
    assert.equal(repositorio.guardados.length, 0);
  });

  test("rechaza nombres vacíos o de más de 10 caracteres", async () => {
    const registro = crearRegistroPuntajes(repositorioPuntajesFalso());
    const veredicto = { valida: true, puntaje: 100 };

    const vacio = await registro.registrar({ idScoreboard: ID_SCOREBOARD, nombre: "   ", veredicto });
    const largo = await registro.registrar({ idScoreboard: ID_SCOREBOARD, nombre: "NombreMuyLargo", veredicto });

    assert.match(vacio.error, /de 1 a 10 caracteres/);
    assert.match(largo.error, /de 1 a 10 caracteres/);
  });

  test("rechaza una partida jugada sin marcador", async () => {
    const registro = crearRegistroPuntajes(repositorioPuntajesFalso());

    const resultado = await registro.registrar({ idScoreboard: null, nombre: "Sofia", veredicto: { valida: true, puntaje: 100 } });

    assert.equal(resultado.error, "La partida no es de un scoreboard");
  });
});

describe("Controladores con repositorios falsos", () => {
  test("GET /scores responde 400 si el id no es un UUID", async () => {
    const { getScores } = crearScoresController(repositorioPuntajesFalso());
    const res = respuestaFalsa();

    await assert.rejects(getScores({ query: { id: "1 OR 1=1" } }, res), /no es un UUID válido/);
    assert.equal(res.statusCode, 400);
  });

  test("GET /scores responde 404 si el marcador no existe", async () => {
    const { getScores } = crearScoresController(repositorioPuntajesFalso());
    const res = respuestaFalsa();

    await assert.rejects(getScores({ query: { id: "00000000-0000-4000-8000-000000000000" } }, res), /no existe/);
    assert.equal(res.statusCode, 404);
  });

  test("renombrar un marcador ajeno responde 404, igual que uno inexistente", async () => {
    const almacenamiento = {
      async renombrar() {
        return null;
      },
    };
    const { renameScoreboard } = crearScoreboardsController(almacenamiento);
    const res = respuestaFalsa();
    const req = { params: { id: ID_SCOREBOARD }, body: { nombre: "Mío" }, user: { id: 2 } };

    await assert.rejects(renameScoreboard(req, res), /no encontrado/);
    assert.equal(res.statusCode, 404);
  });
});

describe("Validaciones", () => {
  test("esUuid acepta UUIDs y rechaza inyecciones", () => {
    assert.equal(esUuid(ID_SCOREBOARD), true);
    assert.equal(esUuid("' OR '1'='1"), false);
    assert.equal(esUuid(42), false);
  });

  test("limpiarTexto quita espacios y descarta lo que no es texto", () => {
    assert.equal(limpiarTexto("  hola "), "hola");
    assert.equal(limpiarTexto({ $ne: null }), "");
  });
});
