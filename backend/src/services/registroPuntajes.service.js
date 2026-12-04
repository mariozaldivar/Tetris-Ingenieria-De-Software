import { esUuid, limpiarTexto } from "../utils/validation.js";

const NOMBRE_MAX = 10;
const MAX_PUNTAJE = 2147483647; // límite de INTEGER en Postgres

export const crearRegistroPuntajes = (almacenamiento) => {
  const registrar = async ({ idScoreboard, nombre, veredicto }) => {
    const nombreLimpio = limpiarTexto(nombre);

    if (!veredicto || !veredicto.valida) {
      return { error: "La partida no fue validada" };
    }

    if (!esUuid(idScoreboard)) {
      return { error: "La partida no es de un scoreboard" };
    }

    if (nombreLimpio.length < 1 || nombreLimpio.length > NOMBRE_MAX) {
      return { error: `El nombre debe tener de 1 a ${NOMBRE_MAX} caracteres` };
    }

    const puntaje = veredicto.puntaje;
    if (!Number.isInteger(puntaje) || puntaje < 0 || puntaje > MAX_PUNTAJE) {
      return { error: "Puntaje fuera de rango" };
    }

    const guardado = await almacenamiento.guardarPuntaje({
      idScoreboard,
      nombre: nombreLimpio,
      puntaje,
    });

    if (!guardado) {
      return { error: "El scoreboard no existe" };
    }

    return { guardado };
  };

  return { registrar };
};
