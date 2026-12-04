import { getScores } from './api.js'
import { getActiveScoreboard } from './activeScoreboard.js'
import { guardarEnServidor } from './antiCheatClient.js'

const SCORES_KEY = "yourtetris-scores";
const MAX_SAVED = 50;
export const NAME_MAX = 10; // mismo límite que la columna puntajes.nombre

function readScores(){
    try{
        const scores = JSON.parse(localStorage.getItem(SCORES_KEY));
        if (Array.isArray(scores)){
            return scores;
        }
    }catch{
        // datos dañados: se empieza sin puntajes
    }
    return [];
}

export async function getLocalTopScores(limit = 5){
    return readScores().slice(0, limit);
}

export async function saveLocalScore(player, score){
    const scores = readScores();
    scores.push({ player, score, date: new Date().toISOString() });
    scores.sort((a, b) => b.score - a.score);

    const best = scores.slice(0, MAX_SAVED);
    localStorage.setItem(SCORES_KEY, JSON.stringify(best));
}

export async function getTopScores(limit = 5){
    const scoreboard = getActiveScoreboard();
    if (!scoreboard){
        return getLocalTopScores(limit);
    }

    const respuesta = await getScores(scoreboard.id, limit);
    const scores = [];
    for (const s of respuesta.scores){
        scores.push({ player: s.nombre, score: s.puntaje, date: s.fecha });
    }
    return scores;
}

// En un scoreboard se guarda por el WebSocket: el servidor usa su propio puntaje, no `score`
export async function saveScore(player, score){
    if (!getActiveScoreboard()){
        await saveLocalScore(player, score);
        return;
    }
    await guardarEnServidor(player);
}
