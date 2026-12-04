import { getScores } from './api.js'

const STORAGE_KEY = "yourtetris-scoreboard";
const listeners = [];
let active = null;

export function getActiveScoreboard(){
    return active;
}

export function onActiveScoreboardChange(listener){
    listeners.push(listener);
}

export function setActiveScoreboard(scoreboard){
    const url = new URL(location.href);

    if (scoreboard){
        active = { id: scoreboard.id, nombre: scoreboard.nombre };
        localStorage.setItem(STORAGE_KEY, active.id);
        url.searchParams.set("scoreboard", active.id);
    }else{
        active = null;
        localStorage.removeItem(STORAGE_KEY);
        url.searchParams.delete("scoreboard");
    }

    // La URL siempre refleja el scoreboard activo, para poder copiarla tal cual
    history.replaceState(null, "", url);

    for (const listener of listeners){
        listener(active);
    }
}

export function shareLink(id){
    return `${location.origin}${location.pathname}?scoreboard=${id}`;
}

// El enlace (?scoreboard=) tiene prioridad sobre el último scoreboard usado
export async function loadActiveScoreboard(){
    let id = new URLSearchParams(location.search).get("scoreboard");
    if (!id){
        id = localStorage.getItem(STORAGE_KEY);
    }

    if (!id){
        setActiveScoreboard(null);
        return;
    }

    try{
        const respuesta = await getScores(id, 1);
        setActiveScoreboard(respuesta.scoreboard);
    }catch{
        setActiveScoreboard(null);
    }
}
