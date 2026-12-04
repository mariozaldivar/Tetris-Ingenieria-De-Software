// Cliente de la API del backend. El front debe servirse desde Express
// (http://localhost:8000) para que estas rutas sean del mismo origen.

const TOKEN_KEY = "yourtetris-token";

export function getToken(){
    try{
        return localStorage.getItem(TOKEN_KEY);
    }catch{
        return null;
    }
}

export function setToken(token){
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
}

// Lanza un Error con el mensaje { error } del backend y su status HTTP
export async function request(method, path, body){
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => null);

    if (!response.ok){
        const error = new Error(data?.error ?? `Error ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return data;
}

// --- Usuarios ---

export function register(username, password){
    return request("POST", "/auth/register", { username, password });
}

export async function login(username, password){
    const { token } = await request("POST", "/auth/login", { username, password });
    setToken(token);
}

export function logout(){
    setToken(null);
}

// null si no hay sesión o el token ya expiró
export async function getMe(){
    if (!getToken()) return null;
    try{
        return await request("GET", "/auth/me");
    }catch(error){
        if (error.status !== 401) throw error;
        setToken(null);
        return null;
    }
}

// --- Scoreboards (requieren sesión) ---

export function listScoreboards(){
    return request("GET", "/scoreboards");
}

export function createScoreboard(nombre){
    return request("POST", "/scoreboards", { nombre });
}

export function renameScoreboard(id, nombre){
    return request("PATCH", `/scoreboards/${encodeURIComponent(id)}`, { nombre });
}

// --- Puntajes (públicos) ---

// { scoreboard: { id, nombre }, scores: [{ nombre, puntaje, fecha }] }
export function getScores(idScoreboard, limit = 10){
    const params = new URLSearchParams({ id: idScoreboard, limit });
    return request("GET", `/scores?${params}`);
}

// Temporal: con el anti-cheat, el puntaje se registrará por el WebSocket
export function postScore(idScoreboard, nombre, puntaje){
    return request("POST", "/scores", { id_scoreboard: idScoreboard, nombre, puntaje });
}
