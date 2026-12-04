import { Game } from '../game-logic/game.js'
import { getLocalTopScores, saveLocalScore } from './scores.js'
import { showRanking } from './ranking.js'
import { getProfile } from './profile.js'
import { showProfile } from './profilePage.js'
import { showSession, onSessionChange, focusAuthForm } from './authPage.js'
import { showGameOver } from './gameOverPage.js'
import { showScoreboards } from './scoreboardsPage.js'
import { loadActiveScoreboard, onActiveScoreboardChange, getActiveScoreboard } from './activeScoreboard.js'
import { iniciarPartida, enviarPieza, terminarPartida, cerrarPartida } from './antiCheatClient.js'
import { startLiveBoard, stopLiveBoard, setLiveScore, setLiveBoardSide } from './liveBoard.js'
import { startSettings, showSettings, discardSettings } from './settingsPage.js'
import { applyAudioSettings, setMusic, rewindMusic, playEffect } from './audio.js'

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
const gameOver = document.getElementById("game-over");
const scoreboards = document.getElementById("scoreboards");
const btnScoreboards = document.getElementById("btn-scoreboards");
const btnScoreboardsPlay = document.getElementById("btn-scoreboards-play");
const btnScoreboardsHome = document.getElementById("btn-scoreboards-home");
const btnHomeBoard = document.getElementById("btn-home-board");
const btnHomeSignup = document.getElementById("btn-home-signup");
const btnBoardsLogin = document.getElementById("btn-boards-login");
const btnBoardsSignup = document.getElementById("btn-boards-signup");
const topScoreText = document.getElementById("top-score");
const gameTopScoreText = document.getElementById("game-top-score");

const settingsButtonIds = ["btn-settings", "btn-game-settings", "btn-ranking-settings", "btn-profile-settings"];

const TOP_SCORE_KEY = "yourtetris-top-score";

let topScore = Number(localStorage.getItem(TOP_SCORE_KEY));
if (!topScore){
    topScore = 0;
}

function showTopScore(){
    let text = "";
    if (topScore > 0){
        text = `: ${topScore}`;
    }
    topScoreText.textContent = text;
    gameTopScoreText.textContent = text;
}

// Si el récord no está en el ranking local (por ejemplo, se cerró la pestaña a media partida), se agrega
async function saveMissingTopScore(){
    const best = await getLocalTopScores(1);

    let bestScore = 0;
    if (best.length > 0){
        bestScore = best[0].score;
    }
    if (topScore <= bestScore){
        return;
    }

    const savedProfile = await getProfile();
    let player = "JUGADOR";
    if (savedProfile.username){
        player = savedProfile.username;
    }
    await saveLocalScore(player, topScore);
}

showTopScore();
saveMissingTopScore();

onActiveScoreboardChange(scoreboard => {
    if (scoreboard){
        btnHomeBoard.hidden = false;
        btnHomeBoard.textContent = `JUGANDO EN: ${scoreboard.nombre.toUpperCase()}`;
    }else{
        btnHomeBoard.hidden = true;
        btnHomeBoard.textContent = "";
    }
});
loadActiveScoreboard();

onSessionChange(user => {
    btnHomeSignup.hidden = Boolean(user);
});
showSession();

const rows = 20;
const cols = 10;
const cellSize = 28;
const space = 0;

const game = new Game(canvasTetris, rows, cols, cellSize, space, canvasNext, canvasHold);
game.onSound = playEffect;
game.onPieceChange = cambio => {
    enviarPieza(game, cambio);
};

startSettings(values => {
    applyAudioSettings(values);
    game.showGhost = values.ghost;
    game.boardTetris.showGrid = values.grid;
    setLiveBoardSide(values.liveBoard);
});

let playing = false;
let starting = false;

function updateTopScore(){
    if (game.score <= topScore){
        return;
    }
    topScore = game.score;
    localStorage.setItem(TOP_SCORE_KEY, topScore);
    showTopScore();
}

function update(){
    updateTopScore();

    if (game.gameOver){
        if (playing){
            playing = false;
            setMusic(false);
            endGame();
        }
        menu.classList.remove("is-hidden");
    }else{
        game.update();
        setLiveScore(game.score);
        score.textContent = game.score;
        level.textContent = game.level;
        lines.textContent = game.lines;
    }

    requestAnimationFrame(update);
}

async function endGame(){
    stopLiveBoard();

    const stats = {
        score: game.score,
        level: game.level,
        lines: game.lines
    };
    stats.veredicto = await terminarPartida(game);

    await showGameOver(stats, () => {
        cerrarPartida();
        openPage(null);
    });
    openPage(gameOver);
}

async function beginGame(){
    let idScoreboard = null;
    const scoreboard = getActiveScoreboard();
    if (scoreboard){
        idScoreboard = scoreboard.id;
    }

    // La semilla la da el servidor; sin servidor se juega con una aleatoria y sin validar
    const seed = await iniciarPartida(game, idScoreboard);

    menu.classList.add("is-hidden");
    if (seed === null){
        game.reset();
    }else{
        game.reset(seed);
    }

    playing = true;
    starting = false;
    startLiveBoard();
    rewindMusic();
    openPage(null);
}

function startGame(){
    if (starting){
        return;
    }
    starting = true;
    setTimeout(beginGame, 200);
}

// Páginas que se abren encima del inicio o del juego. openPage(null) las cierra todas
const pages = [ranking, profile, settings, gameOver, scoreboards];

function openPage(page){
    const settingsOpen = !settings.classList.contains("is-hidden");
    if (page === null && settingsOpen){
        discardSettings();
    }

    for (const p of pages){
        if (p === page){
            p.classList.remove("is-hidden");
        }else{
            p.classList.add("is-hidden");
        }
    }

    // En los ajustes se oye la música para probar el volumen
    setMusic(playing || page === settings);
    menu.inert = page !== null;
}

function goHome(){
    openPage(null);
}

// mode: "login" o "register" para abrir el formulario de la cuenta en ese modo
async function openAccount(mode){
    await Promise.all([showProfile(), showSession(mode)]);
    openPage(profile);
    if (mode){
        focusAuthForm();
    }
}

async function openRanking(){
    await showRanking();
    openPage(ranking);
}

async function openScoreboards(){
    await showScoreboards();
    openPage(scoreboards);
}

async function openSettings(evt){
    evt.stopPropagation();
    game.pause();
    await showSettings();
    openPage(settings);
}

btnMenu.addEventListener("click", startGame);
btnRankingPlay.addEventListener("click", startGame);
btnProfilePlay.addEventListener("click", startGame);
btnScoreboardsPlay.addEventListener("click", startGame);

btnRankingHome.addEventListener("click", goHome);
btnProfileHome.addEventListener("click", goHome);
btnScoreboardsHome.addEventListener("click", goHome);

btnRanking.addEventListener("click", openRanking);
btnScoreboards.addEventListener("click", openScoreboards);
btnHomeBoard.addEventListener("click", openScoreboards);

btnUser.addEventListener("click", () => openAccount());
btnHomeSignup.addEventListener("click", () => openAccount("register"));
btnBoardsLogin.addEventListener("click", () => openAccount("login"));
btnBoardsSignup.addEventListener("click", () => openAccount("register"));

for (const id of settingsButtonIds){
    document.getElementById(id).addEventListener("click", openSettings);
}

btnHome.addEventListener("click", evt => {
    evt.stopPropagation();
    game.gameOver = true;
});

btnSettingsPlay.addEventListener("click", evt => {
    evt.stopPropagation();
    if (playing){
        openPage(null);
        game.resume();
    }else{
        startGame();
    }
});

btnSettingsHome.addEventListener("click", evt => {
    evt.stopPropagation();
    game.gameOver = true;
    openPage(null);
});

update();
