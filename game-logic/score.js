const LINE_POINTS = [0, 100, 300, 500, 800];
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

export function linesPoints(lines, level){
    return LINE_POINTS[lines] * level;
}

export function levelForLines(totalLines){
    return Math.floor(totalLines / 10) + 1;
}

// Curva de velocidad de la guía oficial de Tetris, en milisegundos por fila
export function fallInterval(level){
    return Math.pow(0.8 - (level - 1) * 0.007, level - 1) * 1000;
}
