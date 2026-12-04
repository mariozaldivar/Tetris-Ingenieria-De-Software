const TOKEN_KEY = "yourtetris-token";

export function getToken(){
    try{
        return localStorage.getItem(TOKEN_KEY);
    }catch{
        return null;
    }
}

export function setToken(token){
    if (token){
        localStorage.setItem(TOKEN_KEY, token);
    }else{
        localStorage.removeItem(TOKEN_KEY);
    }
}

async function leerJson(response){
    try{
        return await response.json();
    }catch{
        return null;
    }
}

// Lanza un Error con el mensaje { error } del backend y su status HTTP
export async function request(method, path, body){
    const options = { method, headers: {} };

    if (body !== undefined){
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const token = getToken();
    if (token){
        options.headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(path, options);
    const data = await leerJson(response);

    if (!response.ok){
        let mensaje = `Error ${response.status}`;
        if (data && data.error){
            mensaje = data.error;
        }

        const error = new Error(mensaje);
        error.status = response.status;
        throw error;
    }
    return data;
}

export function register(username, password){
    return request("POST", "/auth/register", { username, password });
}

export async function login(username, password){
    const respuesta = await request("POST", "/auth/login", { username, password });
    setToken(respuesta.token);
}

export function logout(){
    setToken(null);
}

// Regresa null si no hay sesión o si el token ya expiró
export async function getMe(){
    if (!getToken()){
        return null;
    }

    try{
        return await request("GET", "/auth/me");
    }catch(error){
        if (error.status !== 401){
            throw error;
        }
        setToken(null);
        return null;
    }
}

export function listScoreboards(){
    return request("GET", "/scoreboards");
}

export function createScoreboard(nombre){
    return request("POST", "/scoreboards", { nombre });
}

export function renameScoreboard(id, nombre){
    return request("PATCH", `/scoreboards/${encodeURIComponent(id)}`, { nombre });
}

// Regresa { scoreboard: { id, nombre }, scores: [{ nombre, puntaje, fecha }] }
export function getScores(idScoreboard, limit = 10){
    const params = new URLSearchParams({ id: idScoreboard, limit });
    return request("GET", `/scores?${params}`);
}

// Deshabilitado junto con POST /scores
// export function postScore(idScoreboard, nombre, puntaje){
//     return request("POST", "/scores", { id_scoreboard: idScoreboard, nombre, puntaje });
// }
