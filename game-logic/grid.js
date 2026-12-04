import {Tetromino} from './tetromino.js'

const RESOLUTION = 2; // se dibuja al doble de tamaño para que se vea nítido al escalar la pantalla

export class Grid{
    constructor(canvas, rows, cols, cellSize, space){
        this.canvas = canvas;
        this.ctx = null;
        if (canvas){
            this.ctx = canvas.getContext("2d");
        }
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

        this.block = new Tetromino(this.canvas, this.cellSize);
    }

    restartMatriz(){
        for (let r = 0; r < this.rows; r++){
            this.matriz[r] = [];
            for (let c = 0; c < this.cols; c++){
                this.matriz[r][c] = 0;
            }
        }
    }

    drawSquare(x, y, size, color, borderColor, border){
        const borderSize = size / border;

        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, size, size);

        this.ctx.strokeStyle = borderColor;
        this.ctx.lineWidth = borderSize;
        const offset = borderSize / 2;
        this.ctx.strokeRect(x + offset, y + offset, size - borderSize, size - borderSize);
    }

    getCoordinates(col, row){
        return {
            x: col * (this.cellSize + this.space),
            y: row * (this.cellSize + this.space)
        };
    }

    draw(){
        if (!this.ctx){
            return;
        }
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

    drawBackround(){
        for (let r = 0; r < this.rows; r++){
            if (r % 2 === 0){
                this.ctx.fillStyle = "#0A1020";
            }else{
                this.ctx.fillStyle = "#080D1B";
            }
            this.ctx.fillRect(0, this.getCoordinates(0, r).y, this.width, this.cellSize + this.space);
        }
        if (!this.showGrid){
            return;
        }
        this.ctx.fillStyle = "#20304A";
        for (let c = 1; c < this.cols; c++){
            this.ctx.fillRect(this.getCoordinates(c,0).x - 0.5, 0, 1, this.height);
        }
        for (let r = 1; r < this.rows; r++){
            this.ctx.fillRect(0, this.getCoordinates(0,r).y - 0.5, this.width, 1);
        }
    }

    // HOLD y NEXT: cada pieza se centra en un espacio de 2 filas, con 1 fila de separación
    draw2(){
        if (!this.ctx){
            return;
        }
        this.ctx.clearRect(0, 0, this.width, this.height);
        for (let top = 0; top < this.rows; top += 3){
            const cells = this.cellsInSlot(top);
            if (cells.length > 0){
                this.drawCentered(cells, top);
            }
        }
    }

    cellsInSlot(top){
        const cells = [];
        const bottom = Math.min(top + 3, this.rows);
        for (let r = top; r < bottom; r++){
            for (let c = 0; c < this.cols; c++){
                if (this.matriz[r][c] !== 0){
                    cells.push({ r: r, c: c, id: this.matriz[r][c] });
                }
            }
        }
        return cells;
    }

    drawCentered(cells, top){
        let minRow = cells[0].r;
        let maxRow = cells[0].r;
        let minCol = cells[0].c;
        let maxCol = cells[0].c;
        for (const cell of cells){
            minRow = Math.min(minRow, cell.r);
            maxRow = Math.max(maxRow, cell.r);
            minCol = Math.min(minCol, cell.c);
            maxCol = Math.max(maxCol, cell.c);
        }

        const moveCol = (this.cols - 1 - minCol - maxCol) / 2;
        const moveRow = top + (1 - minRow - maxRow) / 2;
        for (const cell of cells){
            const position = this.getCoordinates(cell.c + moveCol, cell.r + moveRow);
            this.block.drawBlock(position.x, position.y, cell.id);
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
