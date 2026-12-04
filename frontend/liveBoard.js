import { getScores } from './api.js'
import { getActiveScoreboard } from './activeScoreboard.js'

const ROWS = 10;
const REFRESH = 5000;

const panel = document.getElementById("live-board");
const title = document.getElementById("live-board-title");
const list = document.getElementById("live-board-list");
const note = document.getElementById("live-board-note");

let scores = [];
let current = 0;
let failed = false;
let timer = null;

function createText(className, text){
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
}

function createRow(rank, nombre, puntaje, isYou){
    const row = document.createElement("li");
    row.className = "live-row";
    if (isYou){
        row.classList.add("is-you");
    }

    row.append(
        createText("live-rank", rank),
        createText("live-name", nombre),
        createText("live-score", puntaje.toLocaleString("es-MX"))
    );
    return row;
}

// En un empate gana el puntaje más antiguo: para superar a alguien hay que tener más puntos
function yourPosition(){
    const top = scores.slice(0, ROWS);
    for (let i = 0; i < top.length; i++){
        if (current > top[i].puntaje){
            return i;
        }
    }
    return top.length;
}

function renderRows(){
    const position = yourPosition();
    const you = { nombre: "TÚ", puntaje: current, isYou: true };

    const entries = [];
    for (const s of scores.slice(0, ROWS)){
        entries.push({ nombre: s.nombre, puntaje: s.puntaje, isYou: false });
    }
    entries.splice(position, 0, you);

    const rows = [];
    for (let i = 0; i < ROWS && i < entries.length; i++){
        const entry = entries[i];
        rows.push(createRow(String(i + 1), entry.nombre, entry.puntaje, entry.isYou));
    }

    // Fuera del top se muestra en la última fila, sin posición exacta
    if (position >= ROWS){
        rows[ROWS - 1] = createRow(`>${ROWS}`, you.nombre, you.puntaje, true);
    }

    list.replaceChildren(...rows);
}

function render(){
    const scoreboard = getActiveScoreboard();

    if (!scoreboard){
        title.textContent = "EN VIVO";
        panel.classList.add("is-empty");
        list.replaceChildren();
        note.textContent = "JUEGA EN UN MARCADOR PARA VER SU CLASIFICACIÓN EN VIVO";
        return;
    }

    title.textContent = scoreboard.nombre.toUpperCase();
    panel.classList.remove("is-empty");
    renderRows();

    if (failed){
        note.textContent = "NO SE PUDO CARGAR EL MARCADOR";
    }else if (scores.length === 0){
        note.textContent = "AÚN NO HAY PUNTAJES: SÉ EL PRIMERO";
    }else{
        note.textContent = "SE ACTUALIZA CADA 5 SEGUNDOS";
    }
}

async function refresh(){
    const scoreboard = getActiveScoreboard();
    if (!scoreboard){
        render();
        return;
    }

    try{
        const respuesta = await getScores(scoreboard.id, ROWS);
        scores = respuesta.scores;
        failed = false;
    }catch{
        failed = true;
    }
    render();
}

export function startLiveBoard(){
    stopLiveBoard();
    current = 0;
    scores = [];
    refresh();
    timer = setInterval(refresh, REFRESH);
}

export function stopLiveBoard(){
    clearInterval(timer);
    timer = null;
}

export function setLiveScore(score){
    if (score === current){
        return;
    }
    current = score;
    render();
}

// side: "left", "right" u "off"
export function setLiveBoardSide(side){
    panel.hidden = side === "off";
    if (side === "left"){
        panel.classList.add("is-left");
    }else{
        panel.classList.remove("is-left");
    }
}

render();
