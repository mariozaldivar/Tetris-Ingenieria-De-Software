// Cada chequeo recibe (sesion, mensaje) y regresa un motivo (string) si detecta
// una trampa, o null si el mensaje es válido. Solo leen la sesión: no la modifican.
export const chequeos = [];

// Las discrepancias no cortan la partida: se acumulan y se juzgan al final
export function aplicarChequeos(sesion, mensaje) {
  for (const chequeo of chequeos) {
    const motivo = chequeo(sesion, mensaje);
    if (motivo) sesion.discrepancias.push({ seq: mensaje.seq, motivo });
  }
}

export function veredicto(sesion) {
  return { valida: sesion.discrepancias.length === 0, motivos: sesion.discrepancias };
}
