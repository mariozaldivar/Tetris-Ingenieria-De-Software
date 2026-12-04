import {defaultSettings, getSettings, saveSettings} from './settings.js'
import {getProfile} from './profile.js'
import {playEffect} from './audio.js'

const form = document.getElementById("settings-form");
const volumeText = document.getElementById("settings-volume-text");
const message = document.getElementById("settings-message");
const photo = document.getElementById("settings-photo");
const username = document.getElementById("settings-username");
const switches = ["music", "effects", "ghost", "grid"];

let applySettings = () => {};

function readForm(){
    const settings = { volume: Number(form.elements.volume.value) };
    switches.forEach(name => settings[name] = form.elements[name].checked);
    return settings;
}

function fillForm(settings){
    switches.forEach(name => form.elements[name].checked = settings[name]);
    form.elements.volume.value = settings.volume;
}

// Changes are heard and seen right away, but only SAVE SETTINGS keeps them
function preview(){
    const settings = readForm();
    const saved = getSettings();
    const changed = Object.keys(settings).some(name => settings[name] !== saved[name]);
    volumeText.textContent = `${settings.volume}%`;
    form.elements.volume.style.setProperty("--value", settings.volume / 100);
    message.textContent = changed ? "You have unsaved changes." : "Your game. Your rules.";
    applySettings(settings);
}

form.addEventListener("input", preview);
form.addEventListener("change", evt => {
    if (evt.target.name === "effects" || evt.target.name === "volume") playEffect("rotate");
});
form.addEventListener("submit", evt => {
    evt.preventDefault();
    saveSettings(readForm());
    preview();
    message.textContent = "Settings saved!";
});
document.getElementById("btn-settings-reset").addEventListener("click", () => {
    fillForm(defaultSettings);
    preview();
});

// Loads the saved settings and calls apply(settings) now and on every change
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
    username.textContent = profile.username || "USERNAME";
    photo.hidden = !profile.photo;
    if (profile.photo) photo.src = profile.photo;
}
