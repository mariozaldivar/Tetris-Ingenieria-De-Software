import { createRandom, randomSeed } from './random.js';

class Position{
    constructor(row, column){
        this.row = row;
        this.column = column;
    }
}

class Tetromino{
    constructor(canvas, cellSize, shapes = [], initPosition = new Position(), id=1){
        this.canvas = canvas;
        this.ctx = null;
        if (canvas){
            this.ctx = canvas.getContext("2d");
        }
        this.cellSize = cellSize;
        this.shapes = shapes;
        this.rotation = 0;
        this.initPosition = initPosition;
        this.position = new Position(this.initPosition.row, this.initPosition.column);
        this.id = id;
    }
    getColorPalette(id){
        const palette = {
            1:{ fill: "#FE941B", edge: "#7A3B06", light: "#FFDB7AD9", dark: "#A84A04CC" }, // T
            2:{ fill: "#1EC923", edge: "#09570E", light: "#94FF99D9", dark: "#097511CC" }, // O
            3:{ fill: "#1537FC", edge: "#06116E", light: "#82A8FFD9", dark: "#061A9ECC" }, // I
            4:{ fill: "#F2D413", edge: "#705904", light: "#FFF794D9", dark: "#A17504CC" }, // S
            5:{ fill: "#EA0303", edge: "#6B0404", light: "#FF857AD9", dark: "#910404CC" }, // Z
            6:{ fill: "#D613D2", edge: "#61065C", light: "#FF91F5D9", dark: "#7D0675CC" }, // J
            7:{ fill: "#FF00D0", edge: "#75045C", light: "#FF8FE5D9", dark: "#A6047DCC" }  // L
        }
        return palette[id] || palette[1]
    }
    drawBlock(x,y,id){
        const palette = this.getColorPalette(id);
        const edge = this.cellSize * 1.3 / 62.4; // proporciones del bloque en Figma
        const bevel = this.cellSize * 2.6 / 62.4;
        const size = this.cellSize - edge*2;
        const left = x + edge;
        const top = y + edge;

        this.ctx.fillStyle = palette.edge;
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
        this.ctx.fillStyle = palette.fill;
        this.ctx.fillRect(left, top, size, size);

        this.ctx.fillStyle = palette.dark;
        this.ctx.fillRect(left, top + size - bevel, size, bevel);
        this.ctx.fillRect(left + size - bevel, top, bevel, size - bevel);

        this.ctx.fillStyle = palette.light;
        this.ctx.fillRect(left, top, size, bevel);
        this.ctx.fillRect(left, top + bevel, bevel, size - bevel);
    }
    currentShape(){
        return this.shapes[this.rotation];
    }
    draw(grid){
        const shape = this.currentShape();
        for (let i = 0; i < shape.length; i++){
            const position = grid.getCoordinates(
                this.position.column + shape[i].column,
                this.position.row + shape[i].row
            );
            this.drawBlock(position.x, position.y, this.id);
        }

    }

    currentPositions(){
        const positions = [];
        const shape = this.currentShape();
        for (let i=0; i<shape.length; i++){
            positions.push(new Position(
                this.position.row + shape[i].row,
                this.position.column + shape[i].column
            ));
        }
        return positions;
    }

    move(row, column){
        this.position.row += row;
        this.position.column += column;
    }
    
    reset(){
        this.rotation = 0;
        this.position = new Position(this.initPosition.row, this.initPosition.column);
    }
}

const TetrominoTypes = {
    T: {
        id: 1,
        initPosition: new Position(0, 3),
        shapes: [
            [new Position(0, 1), new Position(1, 0), new Position(1, 1), new Position(1, 2)],
            [new Position(0, 1), new Position(1, 1), new Position(1, 2), new Position(2, 1)],
            [new Position(1, 0), new Position(1, 1), new Position(1, 2), new Position(2, 1)],
            [new Position(0, 1), new Position(1, 0), new Position(1, 1), new Position(2, 1)]
        ]
    },
    O: {
        id: 2,
        initPosition: new Position(0, 4),
        shapes: [
            [new Position(0, 0), new Position(0, 1), new Position(1, 0), new Position(1, 1)],
        ]
    },
    I: {
        id: 3,
        initPosition: new Position(-1, 3),
        shapes: [
            [new Position(1, 0), new Position(1, 1), new Position(1, 2), new Position(1, 3)],
            [new Position(0, 2), new Position(1, 2), new Position(2, 2), new Position(3, 2)],
            [new Position(2, 0), new Position(2, 1), new Position(2, 2), new Position(2, 3)],
            [new Position(0, 1), new Position(1, 1), new Position(2, 1), new Position(3, 1)]
        ]
    },
    S: {
        id: 4,
        initPosition: new Position(0, 3),
        shapes: [
            [new Position(0, 1), new Position(0, 2), new Position(1, 0), new Position(1, 1)],
            [new Position(0, 1), new Position(1, 1), new Position(1, 2), new Position(2, 2)],
            [new Position(1, 1), new Position(1, 2), new Position(2, 0), new Position(2, 1)],
            [new Position(0, 0), new Position(1, 0), new Position(1, 1), new Position(2, 1)]
        ]
    },
    Z: {
        id: 5,
        initPosition: new Position(0, 3),
        shapes: [
            [new Position(0, 0), new Position(0, 1), new Position(1, 1), new Position(1, 2)],
            [new Position(0, 2), new Position(1, 1), new Position(1, 2), new Position(2, 1)],
            [new Position(1, 0), new Position(1, 1), new Position(2, 1), new Position(2, 2)],
            [new Position(0, 1), new Position(1, 0), new Position(1, 1), new Position(2, 0)]
        ]
    },
    J: {
        id: 6,
        initPosition: new Position(0, 3),
        shapes: [
            [new Position(0, 0), new Position(1, 0), new Position(1, 1), new Position(1, 2)],
            [new Position(0, 1), new Position(0, 2), new Position(1, 1), new Position(2, 1)],
            [new Position(1, 0), new Position(1, 1), new Position(1, 2), new Position(2, 2)],
            [new Position(0, 1), new Position(1, 1), new Position(2, 0), new Position(2, 1)]
        ]
    },
    L: {
        id: 7,
        initPosition: new Position(0, 3),
        shapes: [
            [new Position(0, 2), new Position(1, 0), new Position(1, 1), new Position(1, 2)],
            [new Position(0, 1), new Position(1, 1), new Position(2, 1), new Position(2, 2)],
            [new Position(1, 0), new Position(1, 1), new Position(1, 2), new Position(2, 0)],
            [new Position(0, 0), new Position(0, 1), new Position(1, 1), new Position(2, 1)]
        ]
    }
};


class TetrominosBag{
    constructor (canvas, cellSize, seed = randomSeed()){
        this.canvas = canvas;
        this.cellSize = cellSize;
        this.random = createRandom(seed);
        this.bag = [];
        this.threeNextTetrominos = [];
        this.init();
    }
    init(){
        for (let i =0 ; i<3; i++){
            this.threeNextTetrominos.push(this.getNextTetromino());
        }
    }

    fillBag(){
        const tetrominosTypes = [
            TetrominoTypes.T,
            TetrominoTypes.O,
            TetrominoTypes.I,
            TetrominoTypes.S,
            TetrominoTypes.Z,
            TetrominoTypes.J,
            TetrominoTypes.L,
        ]
        this.bag.length = 0;

        for (const type of tetrominosTypes){
            this.bag.push(new Tetromino(
                this.canvas, this.cellSize, type.shapes, type.initPosition, type.id
            ));
        }

        // Fisher-Yates con el generador de la semilla
        for (let i = this.bag.length - 1; i > 0; i--){
            const j = Math.floor(this.random() * (i + 1));
            const temporal = this.bag[i];
            this.bag[i] = this.bag[j];
            this.bag[j] = temporal;
        }
    }
    getNextTetromino(){
        if(this.bag.length === 0){
            this.fillBag();
        }
        return this.bag.pop();
    }
    nextTetromino(){
        const next = this.threeNextTetrominos.shift();
        this.threeNextTetrominos.push(this.getNextTetromino());
        return next;
    }
    getThreeNextTetrominos(){
        return this.threeNextTetrominos;
    }
    reset(seed = randomSeed()){
        this.random = createRandom(seed);
        this.bag = [];
        this.threeNextTetrominos = [];
        this.init();
    }
}

export {Position, Tetromino, TetrominoTypes, TetrominosBag}


