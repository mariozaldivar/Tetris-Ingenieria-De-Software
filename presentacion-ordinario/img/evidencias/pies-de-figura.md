# Pies de figura para "Evidencias: demo del backend" y "Estrategia de pruebas"

La numeración (Figura N) debe continuar la del documento.

| Archivo | Pie de figura |
|---|---|
| 01-registro.png | Figura N. Registro (`POST /auth/register`): la cuenta se crea con 201 y sin regresar el hash; un username repetido da 409 y una contraseña o un username inválidos dan 400. |
| 02-inicio-de-sesion.png | Figura N. Inicio de sesión (`POST /auth/login`): con credenciales correctas regresa un JWT; con una contraseña incorrecta o un usuario inexistente responde el mismo 401, y `GET /auth/me` con el token regresa la cuenta. |
| 03-creacion-de-marcador.png | Figura N. Creación de marcador (`POST /scoreboards`): con el token se crea con un UUID (201); sin token responde 401, y `GET /scoreboards` lista los marcadores del host. |
| 04-get-scores.png | Figura N. Consulta del leaderboard (`GET /scores?id=`): es público y regresa el marcador recién creado sin puntajes; un id que no es UUID da 400 y un marcador inexistente, 404. |
| 05-front-jugando-en-marcador.png | Figura N. El invitado abre el enlace del marcador (`?scoreboard=<UUID>`) y juega en "Torneo del salón" sin cuenta. |
| 06-front-partida-valida.png | Figura N. Fin de una partida legítima: el anti-cheat la re-simuló por WebSocket y el juego muestra "Verificada por el servidor". |
| 07-log-partida-valida.png | Figura N. Logs del servidor durante esa partida: cada pieza se clasifica (izquierda, gravedad, hardDrop…) y se valida; al final el puntaje del cliente coincide con el del servidor y se guarda (fragmento). |
| 08-front-puntaje-falso.png | Figura N. Partida con el cliente alterado para mandar 999999 puntos: el anti-cheat la rechaza y el botón de guardar queda deshabilitado. |
| 09-log-puntaje-falso.png | Figura N. Logs de la partida con puntaje falso: todas las piezas son válidas, pero el puntaje reportado no coincide con la re-simulación y la partida queda inválida (fragmento). |
| 10-leaderboard-final.png | Figura N. Después de ambas partidas, `GET /scores` y la tabla `puntajes` contienen solo el puntaje válido (322); el falso nunca llegó a la base de datos. |
| 11-seguridad-endpoints.png | Figura N. Pruebas de seguridad: `POST /scores` está deshabilitado (404), las inyecciones SQL se rechazan, un JWT sin firma (`alg: none`) da 401 y otro usuario no puede modificar un marcador ajeno (404). |
| 12-pruebas-unitarias.png | Figura N. Pruebas unitarias (`npm test`, `node:test`): lógica determinista, los chequeos del anti-cheat ante partidas legítimas y manipuladas, y el registro de puntajes y los controladores con repositorios falsos. 22/22 aprobadas. |
| 13-pruebas-integracion.png | Figura N. Pruebas de integración (`npm run test:integracion`) contra el servidor y un PostgreSQL desechable: endpoints REST, seguridad y partidas por WebSocket (legítima, puntaje inventado, pieza imposible, reloj adelantado, sin health check). 26/26 aprobadas. |
