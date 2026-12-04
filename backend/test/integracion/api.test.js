import { describe, test, before } from "node:test";
import assert from "node:assert/strict";
import { URL_BASE, pedir, nombreUnico, crearCuenta } from "../helpers.js";

describe("Registro e inicio de sesión", () => {
  const username = nombreUnico("diego");
  const password = "contrasena-segura";

  test("POST /auth/register crea la cuenta (201) sin regresar el hash", async () => {
    const { status, datos } = await pedir("POST", "/auth/register", { username, password });

    assert.equal(status, 201);
    assert.equal(datos.username, username);
    assert.equal(datos.password_hash, undefined);
  });

  test("POST /auth/register rechaza un username repetido (409)", async () => {
    const { status, datos } = await pedir("POST", "/auth/register", { username, password });

    assert.equal(status, 409);
    assert.equal(datos.error, "Ese username ya está en uso");
  });

  test("POST /auth/register valida username y contraseña (400)", async () => {
    const corto = await pedir("POST", "/auth/register", { username: "ab", password });
    const debil = await pedir("POST", "/auth/register", { username: nombreUnico("x"), password: "123" });

    assert.equal(corto.status, 400);
    assert.equal(debil.status, 400);
  });

  test("POST /auth/login regresa un JWT (200)", async () => {
    const { status, datos } = await pedir("POST", "/auth/login", { username, password });

    assert.equal(status, 200);
    assert.match(datos.token, /^[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  test("POST /auth/login con contraseña incorrecta o usuario inexistente da el mismo 401", async () => {
    const malaContrasena = await pedir("POST", "/auth/login", { username, password: "otra-contrasena" });
    const noExiste = await pedir("POST", "/auth/login", { username: nombreUnico("nadie"), password });

    assert.equal(malaContrasena.status, 401);
    assert.equal(noExiste.status, 401);
    assert.equal(malaContrasena.datos.error, noExiste.datos.error);
  });

  test("GET /auth/me con el token regresa la cuenta (200)", async () => {
    const login = await pedir("POST", "/auth/login", { username, password });
    const { status, datos } = await pedir("GET", "/auth/me", undefined, login.datos.token);

    assert.equal(status, 200);
    assert.equal(datos.username, username);
    assert.ok(datos.ultimo_login);
  });
});

describe("Marcadores (scoreboards)", () => {
  let host;
  let otro;
  let marcador;

  before(async () => {
    host = await crearCuenta();
    otro = await crearCuenta();
  });

  test("POST /scoreboards sin token responde 401", async () => {
    const { status } = await pedir("POST", "/scoreboards", { nombre: "Sin sesión" });
    assert.equal(status, 401);
  });

  test("POST /scoreboards crea un marcador con UUID (201)", async () => {
    const { status, datos } = await pedir("POST", "/scoreboards", { nombre: "Torneo del salón" }, host.token);

    assert.equal(status, 201);
    assert.match(datos.id, /^[0-9a-f-]{36}$/);
    assert.equal(datos.nombre, "Torneo del salón");
    marcador = datos;
  });

  test("GET /scoreboards lista solo los marcadores del usuario", async () => {
    const propios = await pedir("GET", "/scoreboards", undefined, host.token);
    const ajenos = await pedir("GET", "/scoreboards", undefined, otro.token);

    assert.equal(propios.status, 200);
    assert.equal(propios.datos.length, 1);
    assert.equal(propios.datos[0].id, marcador.id);
    assert.equal(ajenos.datos.length, 0);
  });

  test("PATCH /scoreboards/:id renombra el marcador (200)", async () => {
    const { status, datos } = await pedir("PATCH", `/scoreboards/${marcador.id}`, { nombre: "Final del salón" }, host.token);

    assert.equal(status, 200);
    assert.equal(datos.nombre, "Final del salón");
  });

  test("PATCH de un marcador ajeno responde 404", async () => {
    const { status } = await pedir("PATCH", `/scoreboards/${marcador.id}`, { nombre: "Robado" }, otro.token);
    assert.equal(status, 404);
  });

  test("GET /scores?id= es público y regresa el marcador vacío (200)", async () => {
    const { status, datos } = await pedir("GET", `/scores?id=${marcador.id}`);

    assert.equal(status, 200);
    assert.equal(datos.scoreboard.nombre, "Final del salón");
    assert.deepEqual(datos.scores, []);
  });

  test("GET /scores valida id y limit (400) y responde 404 si no existe", async () => {
    const idMalo = await pedir("GET", "/scores?id=123");
    const limiteMalo = await pedir("GET", `/scores?id=${marcador.id}&limit=1000`);
    const noExiste = await pedir("GET", "/scores?id=00000000-0000-4000-8000-000000000000");

    assert.equal(idMalo.status, 400);
    assert.equal(limiteMalo.status, 400);
    assert.equal(noExiste.status, 404);
  });
});

describe("Seguridad de los endpoints", () => {
  test("POST /scores está deshabilitado: no se puede guardar un puntaje sin el anti-cheat", async () => {
    const { status } = await pedir("POST", "/scores", { id_scoreboard: "x", nombre: "hacker", puntaje: 999999 });
    assert.equal(status, 404);
  });

  test("inyección SQL en el login no da acceso", async () => {
    const { status } = await pedir("POST", "/auth/login", { username: "' OR '1'='1' --", password: "x" });
    assert.equal(status, 401);
  });

  test("inyección SQL en GET /scores se rechaza antes de llegar a la base", async () => {
    const id = encodeURIComponent("' OR 1=1; DROP TABLE puntajes; --");
    const { status } = await pedir("GET", `/scores?id=${id}`);
    assert.equal(status, 400);
  });

  test("un JWT sin firma (alg: none) se rechaza", async () => {
    const cabecera = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: 1, username: "admin" })).toString("base64url");
    const tokenFalso = `${cabecera}.${payload}.`;

    const { status } = await pedir("GET", "/auth/me", undefined, tokenFalso);
    assert.equal(status, 401);
  });

  test("un JWT con la firma alterada se rechaza", async () => {
    const cuenta = await crearCuenta();
    const partes = cuenta.token.split(".");
    const payload = Buffer.from(JSON.stringify({ sub: 1, username: "admin" })).toString("base64url");
    const tokenAlterado = `${partes[0]}.${payload}.${partes[2]}`;

    const { status } = await pedir("GET", "/auth/me", undefined, tokenAlterado);
    assert.equal(status, 401);
  });

  test("un JSON mal formado responde 400 sin exponer detalles", async () => {
    const respuesta = await fetch(`${URL_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ username: ",
    });

    assert.equal(respuesta.status, 400);
  });
});
