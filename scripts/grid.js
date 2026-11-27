import {Tetromino} from '/scripts/tetromino.js'
export class Grid{
    constructor(canvas, rows, cols, cellSize, space){
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d"); //poder dibujar dentro del canvas 
        this.rows = rows;
        this.cols = cols;
        this.cellSize = cellSize;
        this.space = space;
        this.matriz = [];
        this.restartMatriz();

        this.canvas.width = this.cols * this.cellSize + (this.space*this.cols);
        this.canvas.height = this.rows * this.cellSize + (this.space*this.rows);

        this.block = new Tetromino(this.canvas,this.cellSize);

    }

    restartMatriz(){ //llenar matriz de ceros 
        for (let r = 0; r < this.rows; r++){
            this.matriz[r] = []; 
            for (let c = 0; c < this.cols; c++){
                this.matriz[r][c] = 0;
            }
        }
    }

    drawSquare(x, y, size, color, borderColor, border){ //dibujar un cuadrado 
        const borderSize = size / border;

        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, size, size); //dibujar un cuadrado relleno desde la coordenada inicial x,y con ancho y alto size 

        this.ctx.strokeStyle = borderColor;
        this.ctx.lineWidth = borderSize;
        this.ctx.strokeRect(x+borderSize/2, y+borderSize/2, size - borderSize, size - borderSize);
    }

    getCoordinates(col, row){ // posicion en pixeles 
        return {x: col * (this.cellSize + this.space),
            y: row * (this.cellSize + this.space)
        }
    }

    draw(){ //dibujar el tablero 
        for (let r = 0; r < this.rows; r++){
            for (let c = 0; c < this.cols; c++){
                const position = this.getCoordinates(c,r);
                if(this.matriz[r][c] !== 0){
                    this.block.drawBlock(position.x, position.y, this.matriz[r][c]);
                }
                else{
                    this.drawSquare(position.x, position.y, this.cellSize, "#000", "#303030", 10);
                }
            }
        }
        this.printMatriz();
    }

    draw2(){
        this.drawBackround();
        for (let r = 0; r < this.rows; r++){
            for (let c = 0; c < this.cols; c++){
                const position = this.getCoordinates(c,r);
                if(this.matriz[r][c] !== 0){
                    if(this.matriz[r][c] === 2){
                        this.block.drawBlock(position.x + this.cellSize, position.y, this.matriz[r][c]);
                    }else if (this.matriz[r][c] === 3){
                        this.block.drawBlock(position.x, position.y, this.matriz[r][c]);
                    } else {
                        this.block.drawBlock(position.x + this.cellSize, position.y, this.matriz[r][c]);
                    }
                    
                }
            }
        }
    }
    drawBackround(){
        this.ctx.fillStyle = "black";
        this.ctx.fillRect(0,0, this.canvas.width, this.canvas.height);
    }

    printMatriz(){
        let text = "";
        this.matriz.forEach((row)=>{
            text += row.join(" ") + "\n";
        });
        console.log(text);
    }
}
