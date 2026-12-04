import { register, login, logout, getMe } from './api.js'

const form = document.getElementById("auth-form");
const inputs = form.querySelector(".auth-inputs");
const label = document.getElementById("auth-label");
const error = document.getElementById("auth-error");
const usernameText = document.getElementById("auth-username");
const submitButton = document.getElementById("btn-auth-submit");
const switchButton = document.getElementById("btn-auth-switch");
const logoutButton = document.getElementById("btn-logout");

let mode = "login";
const listeners = [];

function setMode(newMode){
    mode = newMode;

    if (mode === "register"){
        label.textContent = "CREAR UNA CUENTA";
        submitButton.textContent = "Registrarse";
        switchButton.textContent = "Entrar";
        form.elements.password.autocomplete = "new-password";
    }else{
        label.textContent = "INICIAR SESIÓN";
        submitButton.textContent = "Entrar";
        switchButton.textContent = "Registrarse";
        form.elements.password.autocomplete = "current-password";
    }

    error.textContent = "";
}

function renderSession(user){
    const loggedIn = Boolean(user);

    inputs.hidden = loggedIn;
    submitButton.hidden = loggedIn;
    switchButton.hidden = loggedIn;
    usernameText.hidden = !loggedIn;
    logoutButton.hidden = !loggedIn;

    form.reset();
    setMode(mode);

    if (loggedIn){
        usernameText.textContent = user.username;
        label.textContent = "SESIÓN INICIADA COMO";
    }else{
        usernameText.textContent = "";
    }

    for (const listener of listeners){
        listener(user);
    }
}

form.addEventListener("submit", async evt => {
    evt.preventDefault();
    const username = form.elements.username.value.trim();
    const password = form.elements.password.value;
    error.textContent = "";

    try{
        if (mode === "register"){
            await register(username, password);
        }
        await login(username, password);
        const user = await getMe();
        renderSession(user);
    }catch(err){
        error.textContent = err.message;
    }
});

switchButton.addEventListener("click", () => {
    if (mode === "register"){
        setMode("login");
    }else{
        setMode("register");
    }
    form.elements.username.focus();
});

logoutButton.addEventListener("click", () => {
    logout();
    renderSession(null);
});

export function onSessionChange(listener){
    listeners.push(listener);
}

// newMode abre el formulario directamente en "login" o "register"
export async function showSession(newMode){
    if (newMode){
        mode = newMode;
    }

    try{
        const user = await getMe();
        renderSession(user);
    }catch{
        renderSession(null);
        error.textContent = "Servidor no disponible";
    }
}

// Al abrir la página su transición de visibility tarda un frame en dejarla enfocable
export function focusAuthForm(){
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (!inputs.hidden){
                form.elements.username.focus();
            }
        });
    });
}
