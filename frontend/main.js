import {Game} from '../game-logic/game.js'
import {getTopScores, saveScore} from './scores.js'
import {showRanking} from './ranking.js'
import {getProfile} from './profile.js'
import {showProfile} from './profilePage.js'
import {showSession} from './authPage.js'
import {startSettings, showSettings, discardSettings} from './settingsPage.js'
import {applyAudioSettings, setMusic, rewindMusic, playEffect} from './audio.js'

const canvasTetris = document.getElementById("canvas-tetris");
const canvasNext = document.getElementById("canvas-next");
const canvasHold = document.getElementById("canvas-hold");
const score = document.getElementById("score");
const level = document.getElementById("level");
const lines = document.getElementById("lines");
const menu = document.getElementById("menu");
const btnMenu = document.getElementById("btn-start");
const btnHome = document.getElementById("btn-home");
const ranking = document.getElementById("ranking");
const btnRanking = document.getElementById("btn-ranking");
const btnRankingPlay = document.getElementById("btn-ranking-play");
const btnRankingHome = document.getElementById("btn-ranking-home");
const profile = document.getElementById("profile");
const btnUser = document.getElementById("btn-user");
const btnProfilePlay = document.getElementById("btn-profile-play");
const btnProfileHome = document.getElementById("btn-profile-home");
const settings = document.getElementById("settings");
const btnSettingsPlay = document.getElementById("btn-settings-play");
const btnSettingsHome = document.getElementById("btn-settings-home");
const settingsButtons = ["btn-settings", "btn-game-settings", "btn-ranking-settings", "btn-profile-settings"]
    .map(id => document.getElementById(id));
const topScoreText = document.getElementById("top-score");
const gameTopScoreText = document.getElementById("game-top-score");

const TOP_SCORE_KEY = "yourtetris-top-score";
let topScore = Number(localStorage.getItem(TOP_SCORE_KEY)) || 0;

function showTopScore(){
    const text = topScore > 0 ? `: ${topScore}` : "";
    topScoreText.textContent = text;
    gameTopScoreText.textContent = text;
}
showTopScore();

async function recordScore(points){
    const { username } = await getProfile();
    await saveScore(username || "PLAYER", points);
}

// If the top score is missing from the ranking (for example, the tab was closed mid-game), add it
getTopScores(1).then(([best]) => {
    if (topScore > (best ? best.score : 0)) return recordScore(topScore);
});

const rows = 20;
const cols = 10;
const cellSize = 28;
const space = 0;

const game = new Game(canvasTetris, rows, cols, cellSize, space, canvasNext, canvasHold);
game.onSound = playEffect;

startSettings(values => {
    applyAudioSettings(values);
    game.showGhost = values.ghost;
    game.boardTetris.showGrid = values.grid;
});

let playing = false;

function update(){
    if (game.score > topScore){
        topScore = game.score;
        localStorage.setItem(TOP_SCORE_KEY, topScore);
        showTopScore();
    }
    if (game.gameOver){
        if (playing){ // the game has just ended
            playing = false;
            setMusic(false);
            if (game.score > 0) recordScore(game.score);
        }
        menu.classList.remove("is-hidden");
    }else{
        game.update();
        score.innerHTML = game.score;
        level.innerHTML = game.level;
        lines.innerHTML = game.lines;
    }
    requestAnimationFrame(update); // el metodo solicita al navegador ejecutar un ciclo de animación fluido y sincronizado con la pantalla
}

function startGame(){
    setTimeout(() => {
        menu.classList.add("is-hidden");
        game.reset();
        playing = true;
        rewindMusic();
        openPage(null);
    }, 200);
}

// Pages that open on top of the home screen or the game. openPage(null) closes them
const pages = [ranking, profile, settings];

function openPage(page){
    if (page === null && !settings.classList.contains("is-hidden")) discardSettings(); // forget what was not saved
    pages.forEach(p => p.classList.toggle("is-hidden", p !== page));
    setMusic(playing || page === settings); // in the settings you can hear the volume
    menu.inert = page !== null; // the home screen is still underneath
}

btnMenu.addEventListener("click", startGame);
btnRanking.addEventListener("click", async () => {
    await showRanking();
    openPage(ranking);
});
btnRankingPlay.addEventListener("click", startGame);
btnRankingHome.addEventListener("click", () => openPage(null));

btnUser.addEventListener("click", async () => {
    await Promise.all([showProfile(), showSession()]);
    openPage(profile);
});
btnProfilePlay.addEventListener("click", startGame);
btnProfileHome.addEventListener("click", () => openPage(null));

// El hard drop ahora es con la barra espaciadora; stopPropagation ya no es necesario pero no estorba
btnHome.addEventListener("click", (evt)=>{
    evt.stopPropagation();
    game.gameOver = true; // ends the current game and shows the home screen
});
settingsButtons.forEach(button => button.addEventListener("click", async (evt)=>{
    evt.stopPropagation();
    game.pause();
    await showSettings();
    openPage(settings);
}));
btnSettingsPlay.addEventListener("click", (evt)=>{
    evt.stopPropagation();
    if (playing){ // go back to the paused game
        openPage(null);
        game.resume();
    }else{
        startGame();
    }
});
btnSettingsHome.addEventListener("click", (evt)=>{
    evt.stopPropagation();
    game.gameOver = true;
    openPage(null);
});


update()
