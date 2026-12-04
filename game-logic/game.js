import { TetrominosBag } from './tetromino.js';
import { randomSeed } from './random.js';
import {BoardTetris, BoardNext, BoardHold} from './boardTetris.js'
import { linesPoints, levelForLines, fallInterval, SOFT_DROP_POINTS, HARD_DROP_POINTS } from './score.js';

export class Game {
    constructor(canvas, rows, cols, cellSize, space, canvasNext, canvasHold){
        this.boardTetris = new BoardTetris(canvas, rows, cols, cellSize, space);
        this.tetrominosBag = new TetrominosBag(canvas, cellSize);
        this.currentTetromino = this.tetrominosBag.nextTetromino();
        if (typeof window !== "undefined"){
            this.keyboard();
        }
        this.keys = {up:false, down:false};

        this.lastTime = 0;
        this.lastTime2 = 0;

        this.next = new BoardNext(canvasNext, 8, 4, cellSize, space, this.tetrominosBag.getThreeNextTetrominos());
        this.hold = new BoardHold(canvasHold, 2, 4, cellSize, space);
        this.canHold = true;

        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.gameOver = true;
        this.ending = false;
        this.endTimer = null;
        this.paused = false;
        this.showGhost = true;
        this.onSound = () => {};
        this.onPieceChange = () => {};
        this.pieceNumber = 0;
    }
    isActive(){
        return !this.gameOver && !this.ending && !this.paused;
    }
    pause(){
        this.paused = true;
        this.keys.down = false;
    }
    resume(){
        this.paused = false;
        this.lastTime = Date.now();
    }
    update(){
        if (!this.isActive()){
            return;
        }
        let currentTime = Date.now();
        let deltaTime = currentTime - this.lastTime;
        let deltaTime2 = currentTime - this.lastTime2;

        if(deltaTime >= fallInterval(this.level)){
            this.autoMoveTetrominoDown();
            this.lastTime = currentTime;
        }
        if(deltaTime2 >= 50){
            this.boardTetris.draw();
            if (this.showGhost){
                this.drawTetrominoGhost();
            }
            this.currentTetromino.draw(this.boardTetris);

            this.next.draw2();
            this.hold.draw2();

            if(this.keys.down && this.moveTetrominoDown()){
                this.score += SOFT_DROP_POINTS;
            }

            this.lastTime2 = currentTime;
        }
    }
    autoMoveTetrominoDown(){
        this.currentTetromino.move(1,0);
        if(this.blockedTetromino()){
            this.currentTetromino.move(-1,0);
            this.placeTetromino({ falling: true });
        }else{
            this.pieceChanged({ falling: true });
        }
    }
    pieceChanged(info = {}){
        const cambio = { falling: false, hold: false };
        if (info.falling){
            cambio.falling = true;
        }
        if (info.hold){
            cambio.hold = true;
        }
        this.onPieceChange(cambio);
    }
    blockedTetromino(){
        const tetrominoPositions = this.currentTetromino.currentPositions();
        for (let i = 0; i < tetrominoPositions.length; i++){
            if (!this.boardTetris.isEmpty(tetrominoPositions[i].row, tetrominoPositions[i].column)){
                return true;
            }
        }
        return false;
    }
    moveTetrominoLeft(){
        this.currentTetromino.move(0, -1);
        if(this.blockedTetromino()){
            this.currentTetromino.move(0,1);
        }else{
            this.onSound("move");
            this.pieceChanged();
        }
    }
    moveTetrominoRight(){
        this.currentTetromino.move(0,1);
        if(this.blockedTetromino()){
            this.currentTetromino.move(0, -1);
        }else{
            this.onSound("move");
            this.pieceChanged();
        }
    }
    moveTetrominoDown(){
        this.currentTetromino.move(1,0);
        if(this.blockedTetromino()){
            this.currentTetromino.move(-1,0);
            return false;
        }
        this.pieceChanged();
        return true;
    }
    rotationTetrominoCW(){
        this.rotate(1);
    }
    rotationTetrominoCCW(){
        this.rotate(-1);
    }
    rotate(direction){
        const tetromino = this.currentTetromino;
        const before = tetromino.rotation;
        const totalRotations = tetromino.shapes.length;
        tetromino.rotation = (before + direction + totalRotations) % totalRotations;
        if(this.blockedTetromino()){
            tetromino.rotation = before;
        }else{
            this.pieceChanged();
        }
    }
    placeTetromino(info = {}){
        const tetrominoPositions = this.currentTetromino.currentPositions();
        for (let i = 0; i < tetrominoPositions.length; i++){
            const position = tetrominoPositions[i];
            this.boardTetris.matriz[position.row][position.column] = this.currentTetromino.id;
        }

        const clearedRows = this.boardTetris.clearFullRows();
        this.score += linesPoints(clearedRows, this.level);
        this.lines += clearedRows;
        this.level = levelForLines(this.lines);

        if(this.boardTetris.gameOver()){
            this.ending = true;
            this.boardTetris.draw();
            this.onSound("gameOver");
            this.endTimer = setTimeout(() => {
                this.gameOver = true;
            }, 500);
        }else{
            if (clearedRows > 0){
                this.onSound("clear");
            }else{
                this.onSound("drop");
            }
            this.currentTetromino = this.tetrominosBag.nextTetromino();
            this.next.listTetrominos = this.tetrominosBag.getThreeNextTetrominos();
            this.next.updateMatriz();
            this.canHold = true;
            this.pieceNumber++;
            this.pieceChanged(info);
        }
    }
    dropDistance(position){
        let distance = 0;
        while (this.boardTetris.isEmpty(position.row + distance + 1, position.column)){
            distance++;
        }
        return distance;
    }
    tetrominoDropDistance(){
        let drop = this.boardTetris.rows;
        const tetrominoPositions = this.currentTetromino.currentPositions();
        for (let i = 0; i < tetrominoPositions.length; i++){
            drop = Math.min(drop, this.dropDistance(tetrominoPositions[i]))
        }
        return drop;
    }
    drawTetrominoGhost(){
        const dropDistance = this.tetrominoDropDistance();
        const tetrominoPositions = this.currentTetromino.currentPositions();
        for (let i = 0; i<tetrominoPositions.length; i++){
           const position = this.boardTetris.getCoordinates(
                tetrominoPositions[i].column,
                tetrominoPositions[i].row + dropDistance
           );
           this.boardTetris.drawSquare(position.x, position.y, this.boardTetris.cellSize, "#080D1B", "#F1F7FF", 20);
        }
    }
    dropBlock(){
        const distance = this.tetrominoDropDistance();
        this.score += distance * HARD_DROP_POINTS;
        this.currentTetromino.move(distance, 0);
        this.placeTetromino();
    }

    holdTetromino(){
        if (!this.canHold){
            return;
        }
        if (this.hold.tetromino === null){
            this.hold.tetromino = this.currentTetromino;
            this.currentTetromino = this.tetrominosBag.nextTetromino();
        }else{
            const heldTetromino = this.hold.tetromino;
            this.hold.tetromino = this.currentTetromino;
            this.currentTetromino = heldTetromino;
        }
        this.hold.updateMatriz();
        this.canHold = false;
        this.pieceNumber++;
        this.onSound("hold");
        this.pieceChanged({ hold: true });
    }

    reset(seed = randomSeed()){
        clearTimeout(this.endTimer);
        this.seed = seed;
        this.gameOver = false;
        this.ending = false;
        this.paused = false;
        this.keys = {up:false, down:false};
        this.lastTime = Date.now();
        this.boardTetris.restartMatriz();
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.hold.tetromino = null;
        this.tetrominosBag.reset(seed);
        this.currentTetromino = this.tetrominosBag.nextTetromino();

        this.canHold = true;
        this.pieceNumber = 0;
        this.hold.restartMatriz();
        this.next.restartMatriz();
        this.next.listTetrominos = this.tetrominosBag.getThreeNextTetrominos();
        this.next.updateMatriz();
        this.next.draw2();
    }

    keyboard(){
        window.addEventListener("keydown", (evt)=>{
            if (!this.isActive()){
                return;
            }
            if(evt.key === "ArrowLeft"){
                this.moveTetrominoLeft();
            }
            if(evt.key === "ArrowRight"){
                this.moveTetrominoRight();
            }
            if(evt.key === "ArrowUp" && !this.keys.up){
                const before = this.currentTetromino.rotation;
                this.rotationTetrominoCW();
                if (this.currentTetromino.rotation !== before){
                    this.onSound("rotate");
                }
                this.keys.up = true;
            }
            if(evt.key === "ArrowDown"){
                this.keys.down = true;
            }
            if(evt.key === " "){
                evt.preventDefault(); // la barra espaciadora no debe presionar el botón enfocado
                if (!evt.repeat){
                    this.dropBlock();
                }
            }
            if (evt.key === "c" || evt.key === "C"){
                this.holdTetromino();
            }
        });
        window.addEventListener("keyup", (evt) => {
            if(evt.key === "ArrowUp"){
                this.keys.up = false;
            }
            if(evt.key === "ArrowDown"){
                this.keys.down = false;
            }
        });
    }
}