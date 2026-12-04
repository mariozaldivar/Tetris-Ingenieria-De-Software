const MUSIC_FILE = "assets/audio/music.mp3";
const MUSIC_LEVEL = 0.6;
const EFFECTS_LEVEL = 0.3;

// Cada nota: [frecuencia en Hz, inicio en segundos, duración en segundos]
const effects = {
    move:     { wave: "square",   level: 0.35, notes: [[220, 0, 0.03]] },
    rotate:   { wave: "square",   level: 0.45, notes: [[330, 0, 0.04], [440, 0.03, 0.04]] },
    hold:     { wave: "triangle", level: 0.9,  notes: [[392, 0, 0.06], [294, 0.06, 0.08]] },
    drop:     { wave: "triangle", level: 1,    notes: [[130, 0, 0.06], [80, 0.04, 0.1]] },
    clear:    { wave: "square",   level: 0.6,  notes: [[523, 0, 0.08], [659, 0.07, 0.08], [784, 0.14, 0.08], [1047, 0.21, 0.18]] },
    gameOver: { wave: "square",   level: 0.6,  notes: [[392, 0, 0.16], [330, 0.15, 0.16], [262, 0.3, 0.16], [196, 0.45, 0.35]] }
};

const music = new Audio(MUSIC_FILE);
music.loop = true;
music.preload = "auto";

let settings = null;
let musicWanted = false;
let context = null;

function refreshMusic(){
    if (musicWanted && settings.music && !document.hidden){
        // El navegador bloquea el sonido hasta el primer clic
        music.play().catch(() => {});
    }else{
        music.pause();
    }
}

export function applyAudioSettings(newSettings){
    settings = { ...newSettings };
    music.volume = settings.volume / 100 * MUSIC_LEVEL;
    refreshMusic();
}

export function setMusic(wanted){
    musicWanted = wanted;
    refreshMusic();
}

export function rewindMusic(){
    music.currentTime = 0;
}

function playNote(wave, loudness, note){
    const frequency = note[0];
    const start = note[1];
    const length = note[2];

    const from = context.currentTime + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(loudness, from);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(from);
    oscillator.stop(from + length);
}

export function playEffect(name){
    if (!settings.effects || settings.volume === 0){
        return;
    }

    if (context === null){
        context = new AudioContext();
    }
    if (context.state === "suspended"){
        context.resume();
    }

    const effect = effects[name];
    const loudness = settings.volume / 100 * EFFECTS_LEVEL * effect.level;
    for (const note of effect.notes){
        playNote(effect.wave, loudness, note);
    }
}

document.addEventListener("visibilitychange", refreshMusic);
