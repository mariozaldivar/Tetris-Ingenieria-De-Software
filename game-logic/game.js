import { TetrominosBag } from './tetromino.js';
import { randomSeed } from './random.js';
import {BoardTetris, BoardNext, BoardHold} from './boardTetris.js'
import { linesPoints, levelForLines, fallInterval, SOFT_DROP_POINTS, HARD_DROP_POINTS } from './score.js';

export class Game {
    constructor(canvas, rows, cols, cellSize, space, canvasNext, canvasHold){
        this.boardTetris = new BoardTetris(canvas, rows, cols, cellSize, space);
        this.tetrominosBag = new TetrominosBag(canvas, cellSize);
        this.currentTetromino = this.tetrominosBag.nextTetromino();
        if (typeof window !== "undefined") this.keyboard();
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
        this.ending = false; // true for the half second between losing and the home screen
        this.endTimer = null;
        this.paused = false;
        this.showGhost = true;
        this.onSound = () => {}; // main.js connects it to the sound effects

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
        this.lastTime = Date.now(); // a full second before the piece falls again
    }
    update(){
        if (!this.isActive()) return;
        let currentTime = Date.now();
        let deltaTime = currentTime - this.lastTime;
        let deltaTime2 = currentTime - this.lastTime2;

        if(deltaTime >= fallInterval(this.level)){
            this.autoMoveTetrominoDown();
            this.lastTime = currentTime;
        }
        if(deltaTime2 >= 50){
            this.boardTetris.draw();
            if (this.showGhost) this.drawTetrominoGhost();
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
            this.placeTetromino();
        }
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
        }
    }
    moveTetrominoRight(){
        this.currentTetromino.move(0,1);
        if(this.blockedTetromino()){
            this.currentTetromino.move(0, -1);
        }else{
            this.onSound("move");
        }
    }
    moveTetrominoDown(){
        this.currentTetromino.move(1,0);
        if(this.blockedTetromino()){
            this.currentTetromino.move(-1,0);
            return false;
        }
        return true;
    }
    rotationTetrominoCW(){
        this.currentTetromino.rotation++;
        if(this.currentTetromino.rotation > this.currentTetromino.shapes.length-1){
            this.currentTetromino.rotation = 0;
        }
        if(this.blockedTetromino()){
            this.rotationTetrominoCCW();
        }
    }
    rotationTetrominoCCW(){
        this.currentTetromino.rotation--;
        if(this.currentTetromino.rotation<0){
            this.currentTetromino.rotation = this.currentTetromino.shapes.length -1;
        }
        if(this.blockedTetromino()){
            this.rotationTetrominoCW();
        }
    }
    placeTetromino(){
        const tetrominoPositions = this.currentTetromino.currentPositions();
        for(let i = 0; i< tetrominoPositions.length; i++){
            this.boardTetris.matriz
                    [tetrominoPositions[i].row]
                    [tetrominoPositions[i].column] = this.currentTetromino.id;
        }

        const clearedRows = this.boardTetris.clearFullRows();
        this.score += linesPoints(clearedRows, this.level);
        this.lines += clearedRows;
        this.level = levelForLines(this.lines);

        if(this.boardTetris.gameOver()){
            this.ending = true;
            this.boardTetris.draw(); // show the last piece in its place
            this.onSound("gameOver");
            this.endTimer = setTimeout(() => {
                 this.gameOver = true;
            }, 500);
            return true;
        }else{
            this.onSound(clearedRows > 0 ? "clear" : "drop");
            this.currentTetromino = this.tetrominosBag.nextTetromino();
            this.next.listTetrominos = this.tetrominosBag.getThreeNextTetrominos();
            this.next.updateMatriz();
            this.canHold = true;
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
           let position = this.boardTetris.getCoordinates (
                tetrominoPositions[i].column,
                tetrominoPositions[i].row + dropDistance
           );
           //draw Ghost block 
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
        if (!this.canHold) return;
        if (this.hold.tetromino === null){
            this.hold.tetromino = this.currentTetromino;
            this.currentTetromino = this.tetrominosBag.nextTetromino();
        }else{
            [this.currentTetromino, this.hold.tetromino] = [this.hold.tetromino, this.currentTetromino]
        }
        this.hold.updateMatriz();
        this.canHold = false;
        this.onSound("hold");
    }

    // La misma semilla produce la misma secuencia de piezas (anti-cheat)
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
        this.hold.restartMatriz();
        this.next.restartMatriz();
        this.next.listTetrominos = this.tetrominosBag.getThreeNextTetrominos();
        this.next.updateMatriz();
        this.next.draw2();
    }

    keyboard(){
        window.addEventListener("keydown", (evt)=>{
            if (!this.isActive()) return;
            if(evt.key === "ArrowLeft"){
                this.moveTetrominoLeft();
            }
            if(evt.key === "ArrowRight"){
                this.moveTetrominoRight();
            }
            if(evt.key === "ArrowUp" && !this.keys.up){
                const before = this.currentTetromino.rotation;
                this.rotationTetrominoCW();
                if (this.currentTetromino.rotation !== before) this.onSound("rotate");
                this.keys.up = true;
            }
            if(evt.key === "ArrowDown"){
                this.keys.down = true;
            }
            if(evt.key === " "){
                evt.preventDefault(); // space must not press a focused button
                if (!evt.repeat) this.dropBlock();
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