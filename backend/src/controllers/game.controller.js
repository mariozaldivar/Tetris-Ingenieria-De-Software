/*
 * WebSocket de partidas (startGame): anti-cheat
 *
 * El servidor lleva su propia partida (tablero interno, misma lógica de game-logic/)
 * y nunca usa el puntaje del cliente.
 *
 * 1. Inicio: el cliente manda el id del scoreboard; el servidor crea la sesión y le
 *    envía una semilla. Ambos barajan la bolsa con ella y obtienen las mismas piezas.
 *
 * 2. Mensajes: cada vez que la pieza cambia, el cliente envía
 *      { seq, tiempo, falling, hold, pieza: { id, rotation, row, column } }
 *    - falling: bajó por gravedad (true) o por el jugador (false, soft drop).
 *    - hold: el cambio fue un hold.
 *    Además manda un health check periódico con su tiempo, aunque no haya movimientos.
 *
 * 3. Validación: cada mensaje pasa por el arreglo `chequeos` (services/anticheat.service.js).
 *    Cada chequeo es una función independiente; agregar uno es añadirlo al arreglo.
 *    - Movimiento legal: izquierda/derecha/abajo de 1, rotación ±1, sin chocar.
 *      Si bajó más de una fila, se prueba el hard drop del servidor.
 *    - Pieza nueva: con hold, debe ser la de hold (o la siguiente si estaba vacío) y
 *      solo una vez por pieza; sin hold, la anterior no podía bajar y la nueva es la
 *      siguiente de la bolsa. El servidor fija la pieza, limpia líneas y suma puntos.
 *    - Tiempos: el tiempo del cliente se compara con la hora de recepción del servidor;
 *      la gravedad no puede ser más rápida ni más lenta que fallInterval(nivel) + margen.
 *      El health check permite detectar una pieza que no baja aunque no lleguen movimientos.
 *
 * 4. Discrepancias: no cortan la partida; se acumulan en la sesión.
 *
 * 5. Fin: con el game over del tablero interno se calcula el veredicto. Si es válido,
 *    se guarda el puntaje del servidor con guardarPuntaje; si no, se avisa al cliente
 *    que la partida no fue validada. Sin health checks o al desconectarse, no se guarda.
 */
