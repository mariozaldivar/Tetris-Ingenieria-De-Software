import { register, login, logout, getMe } from './api.js'

const form = document.getElementById("auth-form");
const inputs = form.querySelector(".auth-inputs");
const label = document.getElementById("auth-label");
const error = document.getElementById("auth-error");
const usernameText = document.getElementById("auth-username");
const formButtons = form.querySelectorAll('button[type="submit"]');
const logoutButton = document.getElementById("btn-logout");

// user = respuesta de /auth/me, o null si no hay sesión
function renderSession(user){
    label.textContent = user ? "LOGGED IN AS" : "USERNAME AND PASSWORD";
    inputs.hidden = Boolean(user);
    usernameText.hidden = !user;
    usernameText.textContent = user ? user.username : "";
    formButtons.forEach(button => button.hidden = Boolean(user));
    logoutButton.hidden = !user;
    error.textContent = "";
    form.reset();
}

form.addEventListener("submit", async evt => {
    evt.preventDefault();
    const username = form.elements.username.value.trim();
    const password = form.elements.password.value;
    error.textContent = "";
    try{
        if (evt.submitter?.value === "register") await register(username, password);
        await login(username, password);
        renderSession(await getMe());
    }catch(err){
        error.textContent = err.message; // el mensaje viene del backend
    }
});

logoutButton.addEventListener("click", () => {
    logout();
    renderSession(null);
});

export async function showSession(){
    try{
        renderSession(await getMe());
    }catch{
        renderSession(null);
        error.textContent = "Server not available";
    }
}
