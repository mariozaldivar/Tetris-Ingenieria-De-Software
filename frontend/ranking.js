import {getTopScores} from './scores.js'

const ROWS = 5;
const list = document.getElementById("ranking-list");

function createText(className, text){
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
}

export async function showRanking(){
    const scores = await getTopScores(ROWS);
    const rows = [];
    for (let i = 0; i < ROWS; i++){
        const entry = scores[i];
        const row = document.createElement("li");
        row.className = entry ? "rank-row" : "rank-row is-empty";
        row.append(
            createText("rank-badge", String(i + 1).padStart(2, "0")),
            createText("rank-player", entry ? entry.player : "---"),
            createText("rank-score", entry ? entry.score.toLocaleString("en-US") : "---")
        );
        rows.push(row);
    }
    list.replaceChildren(...rows);
}
