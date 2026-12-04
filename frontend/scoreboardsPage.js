import { getMe, listScoreboards, createScoreboard, renameScoreboard } from './api.js'
import { getActiveScoreboard, setActiveScoreboard, shareLink } from './activeScoreboard.js'

const page = document.getElementById("scoreboards");
const activeLabel = document.getElementById("active-board-label");
const activeLink = document.getElementById("active-board-link");
const copyActiveButton = document.getElementById("btn-copy-active");
const playOfflineButton = document.getElementById("btn-play-offline");
const error = document.getElementById("boards-error");
const loginNote = document.getElementById("boards-login");
const createForm = document.getElementById("board-create-form");
const list = document.getElementById("boards-list");

function renderActive(){
    const scoreboard = getActiveScoreboard();

    if (scoreboard){
        activeLabel.textContent = scoreboard.nombre.toUpperCase();
        activeLink.value = shareLink(scoreboard.id);
    }else{
        activeLabel.textContent = "ESTE EQUIPO";
    }

    activeLink.hidden = !scoreboard;
    copyActiveButton.hidden = !scoreboard;
    playOfflineButton.hidden = !scoreboard;
}

async function copyLink(link, button){
    try{
        await navigator.clipboard.writeText(link);
        const label = button.textContent;
        button.textContent = "¡Copiado!";
        setTimeout(() => {
            button.textContent = label;
        }, 1200);
    }catch{
        error.textContent = "Cópialo desde el campo del enlace";
    }
}

function createElement(tag, className, text){
    const element = document.createElement(tag);
    if (className){
        element.className = className;
    }
    if (text !== undefined){
        element.textContent = text;
    }
    return element;
}

function createButton(text){
    const button = createElement("button", "", text);
    button.type = "button";
    return button;
}

function isActiveBoard(board){
    const active = getActiveScoreboard();
    return active !== null && active.id === board.id;
}

function countText(total){
    if (total === 1){
        return "1 PUNTAJE";
    }
    return `${total} PUNTAJES`;
}

function boardRow(board){
    const isActive = isActiveBoard(board);

    const row = createElement("li", "info-row");
    if (isActive){
        row.classList.add("is-active");
    }

    const info = createElement("div");
    const name = createElement("span", "field-value", board.nombre);
    const input = createElement("input", "field-input");
    input.maxLength = 50;
    input.hidden = true;
    const meta = createElement("span", "board-meta", countText(board.total_puntajes));
    info.append(name, input, meta);

    let playText = "Jugar";
    if (isActive){
        playText = "Activo";
    }
    const play = createButton(playText);
    play.disabled = isActive;
    play.addEventListener("click", () => {
        setActiveScoreboard(board);
        showScoreboards();
    });

    const link = createButton("Enlace");
    link.addEventListener("click", () => {
        copyLink(shareLink(board.id), link);
    });

    const rename = createButton("Renombrar");

    const save = async () => {
        try{
            const renamed = await renameScoreboard(board.id, input.value.trim());
            if (isActive){
                setActiveScoreboard(renamed);
            }
            showScoreboards();
        }catch(err){
            error.textContent = err.message;
        }
    };

    rename.addEventListener("click", () => {
        if (!input.hidden){
            save();
            return;
        }
        name.hidden = true;
        input.hidden = false;
        input.value = board.nombre;
        rename.textContent = "Guardar";
        input.focus();
    });

    input.addEventListener("keydown", evt => {
        if (evt.key === "Enter"){
            save();
        }
        if (evt.key === "Escape"){
            showScoreboards();
        }
    });

    row.append(info, play, link, rename);
    return row;
}

async function currentUser(){
    try{
        return await getMe();
    }catch{
        return null;
    }
}

async function renderBoards(){
    error.textContent = "";
    const user = await currentUser();

    loginNote.hidden = Boolean(user);
    createForm.hidden = !user;
    list.hidden = !user;

    if (!user){
        list.replaceChildren();
        return;
    }

    try{
        const boards = await listScoreboards();
        const rows = [];
        for (const board of boards){
            rows.push(boardRow(board));
        }
        list.replaceChildren(...rows);
    }catch(err){
        error.textContent = err.message;
    }
}

createForm.addEventListener("submit", async evt => {
    evt.preventDefault();
    try{
        await createScoreboard(createForm.elements.nombre.value.trim());
        createForm.reset();
        renderBoards();
    }catch(err){
        error.textContent = err.message;
    }
});

copyActiveButton.addEventListener("click", () => {
    copyLink(activeLink.value, copyActiveButton);
});

playOfflineButton.addEventListener("click", () => {
    setActiveScoreboard(null);
    showScoreboards();
});

page.addEventListener("keydown", evt => {
    evt.stopPropagation(); // escribir aquí no debe mover piezas
});

export async function showScoreboards(){
    renderActive();
    await renderBoards();
}
