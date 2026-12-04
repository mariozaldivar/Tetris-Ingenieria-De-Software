import { saveScore, NAME_MAX } from './scores.js'
import { getActiveScoreboard } from './activeScoreboard.js'
import { getMe } from './api.js'
import { getProfile } from './profile.js'

const LAST_NAME_KEY = "yourtetris-last-name";

const page = document.getElementById("game-over");
const form = document.getElementById("game-over-form");
const nameInput = document.getElementById("game-over-name");
const target = document.getElementById("game-over-target");
const verdict = document.getElementById("game-over-verdict");
const error = document.getElementById("game-over-error");
const saveButton = form.querySelector('button[type="submit"]');

let finalScore = 0;
let onClose = () => {};

async function accountName(){
    try{
        const user = await getMe();
        if (user){
            return user.username;
        }
    }catch{
        // sin servidor se usa el perfil local
    }
    return "";
}

// El último nombre usado; si no hay, el de la cuenta o el del perfil local
async function defaultName(){
    const last = localStorage.getItem(LAST_NAME_KEY);
    if (last){
        return last;
    }

    let name = await accountName();
    if (!name){
        const profile = await getProfile();
        name = profile.username;
    }
    return name.slice(0, NAME_MAX).toUpperCase();
}

form.addEventListener("submit", async evt => {
    evt.preventDefault();
    const nombre = nameInput.value.trim().toUpperCase();

    if (!nombre){
        error.textContent = "Escribe tu nombre";
        nameInput.focus();
        return;
    }

    saveButton.disabled = true;
    error.textContent = "";

    try{
        await saveScore(nombre, finalScore);
        localStorage.setItem(LAST_NAME_KEY, nombre);
        onClose();
    }catch(err){
        error.textContent = err.message;
        saveButton.disabled = false;
    }
});

document.getElementById("btn-game-over-skip").addEventListener("click", () => {
    onClose();
});

page.addEventListener("keydown", evt => {
    evt.stopPropagation(); // escribir el nombre no debe mover piezas
    if (evt.key === "Escape"){
        onClose();
    }
});

function renderVerdict(veredicto){
    if (!veredicto){
        verdict.classList.remove("is-valid");
        verdict.textContent = "SIN VERIFICAR: NO HAY CONEXIÓN CON EL SERVIDOR";
        return;
    }

    if (veredicto.valida){
        verdict.classList.add("is-valid");
        verdict.textContent = "✓ VERIFICADA POR EL SERVIDOR";
        return;
    }

    const motivo = veredicto.motivos[0].motivo.toUpperCase();
    verdict.classList.remove("is-valid");
    verdict.textContent = `✗ NO VALIDADA: ${motivo}`;
}

// veredicto: respuesta del anti-cheat, o null si la partida no se validó
export async function showGameOver(resultado, close){
    finalScore = resultado.score;
    onClose = close;

    document.getElementById("final-score").textContent = resultado.score.toLocaleString("es-MX");
    document.getElementById("final-level").textContent = resultado.level;
    document.getElementById("final-lines").textContent = resultado.lines;

    const scoreboard = getActiveScoreboard();
    const veredicto = resultado.veredicto;
    const validada = Boolean(veredicto && veredicto.valida);

    if (scoreboard){
        target.textContent = `SE GUARDARÁ EN: ${scoreboard.nombre.toUpperCase()}`;
    }else{
        target.textContent = "SE GUARDARÁ EN ESTE EQUIPO";
    }

    renderVerdict(veredicto);

    // Un scoreboard solo acepta partidas validadas; en este navegador se puede guardar igual
    if (scoreboard && !validada){
        saveButton.disabled = true;
        error.textContent = "Esta partida no se puede guardar en el marcador";
    }else{
        saveButton.disabled = false;
        error.textContent = "";
    }

    nameInput.value = await defaultName();
    setTimeout(() => nameInput.focus());
}
