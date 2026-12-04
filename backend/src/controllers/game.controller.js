/*
 * WebSocket de partidas (/ws): anti-cheat
 *
 * El servidor lleva su propia partida con la lógica de game-logic/ y nunca usa el
 * puntaje del cliente. Flujo de mensajes:
 *   cliente → startGame { idScoreboard, tiempo }       servidor → semilla { seed }
 *   cliente → pieza { seq, tiempo, falling, hold, n, pieza: { id, rotation, row, column } }
 *   cliente → health { tiempo, pausada }  (cada segundo)
 *   cliente → fin { tiempo, abandono, puntaje }         servidor → veredicto { valida, puntaje, motivos }
 *   cliente → guardar { nombre }                        servidor → guardado { puntaje } | error { mensaje }
 * Las discrepancias no cortan la partida: se juzgan al final (services/anticheat.service.js).
 * Al guardar, el veredicto pasa directo al registro de puntajes (services/registroPuntajes.service.js).
 */
import { randomBytes } from "node:crypto";
import { WebSocketServer } from "ws";
import { esUuid } from "../utils/validation.js";
import { crearSesion, procesarMensaje, terminarPartida, veredicto } from "../services/anticheat.service.js";

const LIMITE_SIN_HEALTH = 5000;
const INTERVALO_VIGILANCIA = 1000;

const log = (id, texto) => {
  console.log(`[ws ${id}] ${texto}`);
};

const describirPieza = (pieza) => {
  return `pieza ${pieza.id} r${pieza.rotation} (${pieza.row},${pieza.column})`;
};

const describirMotivos = (motivos) => {
  if (motivos.length === 0) {
    return "✓";
  }
  return `✗ ${motivos.join("; ")}`;
};

const describirEstado = (sesion) => {
  if (!sesion) {
    return "sin partida";
  }
  if (sesion.terminada) {
    return "partida terminada";
  }
  return "partida sin terminar (no se guarda)";
};

export const crearServidorPartidas = (httpServer, registro) => {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket, req) => {
    const id = randomBytes(3).toString("hex");
    let sesion = null;
    let ultimoMensaje = Date.now();

    log(id, `conexión desde ${req.socket.remoteAddress}`);

    const enviar = (mensaje) => {
      if (socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify(mensaje));
      }
    };

    const vigilarHealth = () => {
      if (!sesion || sesion.terminada) {
        return;
      }
      if (Date.now() - ultimoMensaje <= LIMITE_SIN_HEALTH) {
        return;
      }

      sesion.discrepancias.push({ seq: sesion.seq, motivo: "dejaron de llegar health checks" });
      log(id, "✗ sin health check: la partida queda inválida");
      ultimoMensaje = Date.now();
    };

    const vigilancia = setInterval(vigilarHealth, INTERVALO_VIGILANCIA);

    const startGame = (mensaje) => {
      let idScoreboard = null;
      if (esUuid(mensaje.idScoreboard)) {
        idScoreboard = mensaje.idScoreboard;
      }

      sesion = crearSesion(idScoreboard, mensaje.tiempo);
      enviar({ tipo: "semilla", seed: sesion.seed });

      let destino = "local";
      if (idScoreboard) {
        destino = idScoreboard;
      }
      log(id, `startGame semilla=${sesion.seed} scoreboard=${destino}`);
    };

    const pieza = (mensaje) => {
      const resultado = procesarMensaje(sesion, mensaje);

      let transicion = "?";
      if (resultado.transicion) {
        transicion = resultado.transicion;
      }

      const estado = describirMotivos(resultado.motivos);
      log(id, `#${mensaje.seq} ${transicion} ${describirPieza(mensaje.pieza)} score=${sesion.game.score} ${estado}`);
    };

    const health = (mensaje) => {
      const resultado = procesarMensaje(sesion, mensaje);
      if (resultado.motivos.length > 0) {
        log(id, `health ${describirMotivos(resultado.motivos)}`);
      }
    };

    const fin = (mensaje) => {
      const resultado = terminarPartida(sesion, mensaje);
      enviar({ tipo: "veredicto", ...resultado });

      let abandono = "";
      if (mensaje.abandono) {
        abandono = "(abandono) ";
      }

      let estado = "INVÁLIDA";
      if (resultado.valida) {
        estado = "VÁLIDA";
      }

      log(id, `fin ${abandono}puntaje cliente=${mensaje.puntaje} servidor=${resultado.puntaje} → ${estado}`);
      for (const discrepancia of resultado.motivos) {
        log(id, `   motivo (#${discrepancia.seq}): ${discrepancia.motivo}`);
      }
    };

    const guardar = async (mensaje) => {
      let nombre = "";
      if (typeof mensaje.nombre === "string") {
        nombre = mensaje.nombre.trim();
      }

      const rechazar = (motivo) => {
        enviar({ tipo: "error", mensaje: motivo });
        log(id, `guardar "${nombre}" rechazado: ${motivo}`);
      };

      if (!sesion.terminada) {
        rechazar("La partida no ha terminado");
        return;
      }
      if (sesion.guardada) {
        rechazar("El puntaje ya se guardó");
        return;
      }

      // El cliente solo aporta el nombre; el puntaje y la validez vienen del anti-cheat
      const resultado = await registro.registrar({
        idScoreboard: sesion.idScoreboard,
        nombre,
        veredicto: veredicto(sesion),
      });

      if (resultado.error) {
        rechazar(resultado.error);
        return;
      }

      sesion.guardada = true;
      enviar({ tipo: "guardado", puntaje: resultado.guardado.puntaje });
      log(id, `guardado "${nombre}" ${resultado.guardado.puntaje} pts en ${sesion.idScoreboard}`);
    };

    const manejadores = { startGame, pieza, health, fin, guardar };

    socket.on("message", async (datos) => {
      ultimoMensaje = Date.now();

      let mensaje;
      try {
        mensaje = JSON.parse(datos);
      } catch {
        log(id, "mensaje que no es JSON, ignorado");
        return;
      }

      if (!mensaje || !Object.hasOwn(manejadores, mensaje.tipo)) {
        log(id, "tipo de mensaje desconocido, ignorado");
        return;
      }

      if (mensaje.tipo !== "startGame" && !sesion) {
        log(id, `${mensaje.tipo} antes de startGame, ignorado`);
        return;
      }

      try {
        await manejadores[mensaje.tipo](mensaje);
      } catch (err) {
        log(id, `✗ error procesando ${mensaje.tipo}: ${err.message}`);
        if (sesion) {
          sesion.discrepancias.push({ seq: sesion.seq, motivo: `mensaje inválido (${mensaje.tipo})` });
        }
      }
    });

    socket.on("close", () => {
      clearInterval(vigilancia);
      log(id, `desconexión: ${describirEstado(sesion)}`);
    });
  });

  return wss;
};
