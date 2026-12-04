// Where the player's profile is saved. Today: this browser (localStorage).
// To go online, only this file has to change: keep the same two functions
// and call the database from inside them. They are already async for that.
// Do not save passwords here: login belongs on the server.

const PROFILE_KEY = "yourtetris-profile";

const emptyProfile = { id: "", username: "", email: "", phone: "", country: "", photo: "" };

function createId(){
    const number = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    return "TET-" + String(number).padStart(6, "0");
}

// country is a 2 letter code ("US"), photo is a small image as a data URL
export async function getProfile(){
    let saved = null;
    try{
        saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    }catch{
        // damaged data: start again with an empty profile
    }
    const profile = { ...emptyProfile, ...saved };
    if (!profile.id){
        profile.id = createId();
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }
    return profile;
}

// saveProfile({ email: "a@b.com" }) changes only the email
export async function saveProfile(changes){
    const profile = { ...await getProfile(), ...changes };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return profile;
}
