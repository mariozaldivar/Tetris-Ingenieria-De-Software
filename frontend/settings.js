// The game settings, saved in this browser

const SETTINGS_KEY = "yourtetris-settings";

export const defaultSettings = { music: true, effects: true, volume: 75, ghost: true, grid: true };

export function getSettings(){
    try{
        return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
    }catch{
        return { ...defaultSettings };
    }
}

export function saveSettings(settings){
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
