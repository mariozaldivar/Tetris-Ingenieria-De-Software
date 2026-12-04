// Generador pseudoaleatorio con semilla (mulberry32): la misma semilla produce
// siempre la misma secuencia, en el navegador y en el servidor.
export function createRandom(seed){
    let state = seed >>> 0;
    return function random(){
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Para jugar sin servidor; en una partida validada la semilla la da el servidor
export function randomSeed(){
    return Math.floor(Math.random() * 4294967296);
}
