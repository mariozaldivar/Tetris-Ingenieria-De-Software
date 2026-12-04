// Where the scores are saved. Today: this browser (localStorage).
// To go online, only this file has to change: keep the same two functions
// and call the database from inside them. They are already async for that.

const SCORES_KEY = "yourtetris-scores";
const MAX_SAVED = 50;

function readScores(){
    try{
        const scores = JSON.parse(localStorage.getItem(SCORES_KEY));
        return Array.isArray(scores) ? scores : [];
    }catch{
        return [];
    }
}

// Returns the best scores, highest first: [{ player: "NAME", score: 140 }, ...]
export async function getTopScores(limit = 5){
    return readScores().slice(0, limit);
}

export async function saveScore(player, score){
    const scores = readScores();
    scores.push({ player, score, date: new Date().toISOString() });
    scores.sort((a, b) => b.score - a.score);
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, MAX_SAVED)));
}
