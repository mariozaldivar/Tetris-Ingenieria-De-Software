import { getTopScores } from './scores.js'
import { getActiveScoreboard } from './activeScoreboard.js'

const ROWS = 5;
const list = document.getElementById("ranking-list");
const subtitle = document.getElementById("ranking-subtitle");
const note = document.getElementById("ranking-note");

function createText(className, text){
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
}

function createRow(position, entry){
    const row = document.createElement("li");
    const badge = String(position).padStart(2, "0");

    if (entry){
        row.className = "rank-row";
        row.append(
            createText("rank-badge", badge),
            createText("rank-player", entry.player),
            createText("rank-score", entry.score.toLocaleString("es-MX"))
        );
    }else{
        row.className = "rank-row is-empty";
        row.append(
            createText("rank-badge", badge),
            createText("rank-player", "---"),
            createText("rank-score", "---")
        );
    }
    return row;
}

export async function showRanking(){
    const scoreboard = getActiveScoreboard();

    if (scoreboard){
        subtitle.textContent = scoreboard.nombre.toUpperCase();
        note.textContent = "MARCADOR EN LÍNEA";
    }else{
        subtitle.textContent = "MEJORES PUNTAJES DE SIEMPRE";
        note.textContent = "PUNTAJES GUARDADOS EN ESTE EQUIPO";
    }

    let scores = [];
    try{
        scores = await getTopScores(ROWS);
    }catch{
        note.textContent = "NO SE PUDO CARGAR EL MARCADOR EN LÍNEA";
    }

    const rows = [];
    for (let i = 0; i < ROWS; i++){
        rows.push(createRow(i + 1, scores[i]));
    }
    list.replaceChildren(...rows);
}
