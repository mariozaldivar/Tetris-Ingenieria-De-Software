const TIEMPO_ESPERA = 3000;
const INTERVALO_HEALTH = 1000;

let socket = null;
let seq = 0;
let healthTimer = null;
let esperando = null;

function conectado(){
    return socket !== null && socket.readyState === WebSocket.OPEN;
}

function enviar(mensaje){
    if (conectado()){
        socket.send(JSON.stringify(mensaje));
    }
}

// Espera el siguiente mensaje del servidor de alguno de esos tipos, o null si no llega a tiempo
function esperar(tipos){
    return new Promise(resolve => {
        const timer = setTimeout(() => {
            esperando = null;
            resolve(null);
        }, TIEMPO_ESPERA);

        esperando = { tipos, resolve, timer };
    });
}

function alRecibir(evt){
    const mensaje = JSON.parse(evt.data);

    if (!esperando || !esperando.tipos.includes(mensaje.tipo)){
        return;
    }

    clearTimeout(esperando.timer);
    esperando.resolve(mensaje);
    esperando = null;
}

function abrirConexion(){
    let protocolo = "ws";
    if (location.protocol === "https:"){
        protocolo = "wss";
    }

    socket = new WebSocket(`${protocolo}://${location.host}/ws`);
    socket.addEventListener("message", alRecibir);

    return new Promise(resolve => {
        socket.addEventListener("open", () => resolve(true), { once: true });
        socket.addEventListener("error", () => resolve(false), { once: true });
    });
}

export function cerrarPartida(){
    clearInterval(healthTimer);
    if (socket){
        socket.close();
    }
    socket = null;
}

// Regresa la semilla de la partida, o null si el servidor no está disponible (se juega sin validar)
export async function iniciarPartida(game, idScoreboard){
    cerrarPartida();
    seq = 0;

    const abierto = await abrirConexion();
    if (!abierto){
        return null;
    }

    const respuesta = esperar(["semilla"]);
    enviar({ tipo: "startGame", idScoreboard, tiempo: Date.now() });
    const semilla = await respuesta;
    if (!semilla){
        return null;
    }

    healthTimer = setInterval(() => {
        const pausada = game.paused || document.hidden;
        enviar({ tipo: "health", tiempo: Date.now(), pausada });
    }, INTERVALO_HEALTH);

    return semilla.seed;
}

export function enviarPieza(game, cambio){
    const tetromino = game.currentTetromino;
    seq = seq + 1;

    enviar({
        tipo: "pieza",
        seq: seq,
        tiempo: Date.now(),
        falling: cambio.falling,
        hold: cambio.hold,
        n: game.pieceNumber,
        pieza: {
            id: tetromino.id,
            rotation: tetromino.rotation,
            row: tetromino.position.row,
            column: tetromino.position.column
        }
    });
}

// Regresa { valida, puntaje, motivos }, o null si la partida no se estaba validando
export async function terminarPartida(game){
    clearInterval(healthTimer);
    if (!conectado()){
        return null;
    }

    const respuesta = esperar(["veredicto"]);
    enviar({ tipo: "fin", tiempo: Date.now(), abandono: !game.ending, puntaje: game.score });
    return respuesta;
}

export async function guardarEnServidor(nombre){
    if (!conectado()){
        throw new Error("No hay conexión con el servidor");
    }

    const respuesta = esperar(["guardado", "error"]);
    enviar({ tipo: "guardar", nombre });
    const mensaje = await respuesta;

    if (!mensaje){
        throw new Error("El servidor no respondió");
    }
    if (mensaje.tipo === "error"){
        throw new Error(mensaje.mensaje);
    }
    return mensaje;
}
