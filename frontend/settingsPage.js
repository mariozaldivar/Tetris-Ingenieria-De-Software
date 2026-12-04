import { defaultSettings, getSettings, saveSettings } from './settings.js'
import { getProfile } from './profile.js'
import { playEffect } from './audio.js'

const form = document.getElementById("settings-form");
const volumeText = document.getElementById("settings-volume-text");
const message = document.getElementById("settings-message");
const photo = document.getElementById("settings-photo");
const username = document.getElementById("settings-username");
const switches = ["music", "effects", "ghost", "grid"];

let applySettings = () => {};

function readForm(){
    const settings = {
        volume: Number(form.elements.volume.value),
        liveBoard: form.elements.liveBoard.value
    };
    for (const name of switches){
        settings[name] = form.elements[name].checked;
    }
    return settings;
}

function fillForm(settings){
    for (const name of switches){
        form.elements[name].checked = settings[name];
    }
    form.elements.volume.value = settings.volume;
    form.elements.liveBoard.value = settings.liveBoard;
}

function hasChanges(settings){
    const saved = getSettings();
    for (const name of Object.keys(settings)){
        if (settings[name] !== saved[name]){
            return true;
        }
    }
    return false;
}

// Los cambios se oyen y se ven al momento, pero solo GUARDAR AJUSTES los conserva
function preview(){
    const settings = readForm();

    volumeText.textContent = `${settings.volume}%`;
    form.elements.volume.style.setProperty("--value", settings.volume / 100);

    if (hasChanges(settings)){
        message.textContent = "Tienes cambios sin guardar.";
    }else{
        message.textContent = "Tu juego. Tus reglas.";
    }

    applySettings(settings);
}

form.addEventListener("input", preview);

form.addEventListener("change", evt => {
    if (evt.target.name === "effects" || evt.target.name === "volume"){
        playEffect("rotate");
    }
});

form.addEventListener("submit", evt => {
    evt.preventDefault();
    saveSettings(readForm());
    preview();
    message.textContent = "¡Ajustes guardados!";
});

document.getElementById("btn-settings-reset").addEventListener("click", () => {
    fillForm(defaultSettings);
    preview();
});

// Carga los ajustes guardados y llama apply(settings) ahora y en cada cambio
export function startSettings(apply){
    applySettings = apply;
    discardSettings();
}

export function discardSettings(){
    fillForm(getSettings());
    preview();
}

export async function showSettings(){
    discardSettings();
    const profile = await getProfile();

    if (profile.username){
        username.textContent = profile.username;
    }else{
        username.textContent = "USUARIO";
    }

    if (profile.photo){
        photo.hidden = false;
        photo.src = profile.photo;
    }else{
        photo.hidden = true;
    }
}
