const SETTINGS_KEY = "yourtetris-settings";

export const defaultSettings = {
    music: true,
    effects: true,
    volume: 75,
    ghost: true,
    grid: true,
    liveBoard: "right"
};

export function getSettings(){
    const settings = { ...defaultSettings };
    try{
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        Object.assign(settings, saved);
    }catch{
        // datos dañados: se usan los valores por defecto
    }
    return settings;
}

export function saveSettings(settings){
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
