const PROFILE_KEY = "yourtetris-profile";

function readProfile(){
    try{
        const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
        if (saved){
            return saved;
        }
    }catch{
        // datos dañados: se empieza con un perfil vacío
    }
    return {};
}

// Solo se conservan el nombre y la foto; los campos viejos (email, phone, country, id) se descartan
export async function getProfile(){
    const saved = readProfile();
    const profile = { username: "", photo: "" };

    if (typeof saved.username === "string"){
        profile.username = saved.username;
    }
    if (typeof saved.photo === "string"){
        profile.photo = saved.photo;
    }
    return profile;
}

export async function saveProfile(changes){
    const profile = await getProfile();
    Object.assign(profile, changes);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return profile;
}
