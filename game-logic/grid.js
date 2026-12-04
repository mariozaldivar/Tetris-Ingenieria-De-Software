import {Tetromino} from './tetromino.js'

const RESOLUTION = 2; // draw at double size so it stays sharp when the screen scales it

export class Grid{
    constructor(canvas, rows, cols, cellSize, space){
        this.canvas = canvas;
        this.ctx = canvas?.getContext("2d"); //poder dibujar dentro del canvas
        this.rows = rows;
        this.cols = cols;
        this.cellSize = cellSize;
        this.space = space;
        this.matriz = [];
        this.showGrid = true;
        this.restartMatriz();

        this.width = this.cols * (this.cellSize + this.space);
        this.height = this.rows * (this.cellSize + this.space);
        // Sin canvas (backend) solo se usa la lógica, no se dibuja
        if (this.canvas) {
            this.canvas.width = this.width * RESOLUTION;
            this.canvas.height = this.height * RESOLUTION;
            this.ctx.scale(RESOLUTION, RESOLUTION);
        }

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
        if (!this.ctx) return;
        this.drawBackround();
        for (let r = 0; r < this.rows; r++){
            for (let c = 0; c < this.cols; c++){
                if(this.matriz[r][c] !== 0){
                    const position = this.getCoordinates(c,r);
                    this.block.drawBlock(position.x, position.y, this.matriz[r][c]);
                }
            }
        }
        this.printMatriz();
    }

    drawBackround(){ //filas alternadas y lineas guia
        for (let r = 0; r < this.rows; r++){
            this.ctx.fillStyle = r % 2 === 0 ? "#0A1020" : "#080D1B";
            this.ctx.fillRect(0, this.getCoordinates(0,r).y, this.width, this.cellSize + this.space);
        }
        if (!this.showGrid) return;
        this.ctx.fillStyle = "#20304A";
        for (let c = 1; c < this.cols; c++){
            this.ctx.fillRect(this.getCoordinates(c,0).x - 0.5, 0, 1, this.height);
        }
        for (let r = 1; r < this.rows; r++){
            this.ctx.fillRect(0, this.getCoordinates(0,r).y - 0.5, this.width, 1);
        }
    }

    draw2(){ //dibujar HOLD y NEXT: cada pieza centrada en un espacio de 2 filas, con 1 fila de separacion
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.width, this.height);
        for (let top = 0; top < this.rows; top += 3){
            const cells = [];
            for (let r = top; r < Math.min(top + 3, this.rows); r++){
                for (let c = 0; c < this.cols; c++){
                    if(this.matriz[r][c] !== 0) cells.push({r, c, id: this.matriz[r][c]});
                }
            }
            if (cells.length === 0) continue;

            const rs = cells.map(cell => cell.r);
            const cs = cells.map(cell => cell.c);
            const moveCol = (this.cols - 1 - Math.min(...cs) - Math.max(...cs)) / 2;
            const moveRow = top + (1 - Math.min(...rs) - Math.max(...rs)) / 2;
            cells.forEach(cell => {
                const position = this.getCoordinates(cell.c + moveCol, cell.r + moveRow);
                this.block.drawBlock(position.x, position.y, cell.id);
            });
        }
    }

    printMatriz(){
        let text = "";
        this.matriz.forEach((row)=>{
            text += row.join(" ") + "\n";
        });
        console.log(text);
    }
}
