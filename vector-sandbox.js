/**
 * Vector Sandbox Module - Handles HTML5 Canvas Vector drawing and physics
 * For AegisEdu Capstone Project
 */

class VectorSandbox {
    constructor(canvasId, onChangeCallback) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.onChange = onChangeCallback;

        // Origin point (center of the canvas)
        this.origin = { x: 0, y: 0 };
        this.gridSize = 30; // pixels per unit grid block
        
        // Vectors represented in grid units relative to origin
        // Vector A: starts at (0,0), ends at (4, 3)
        this.vecA = { x: 4, y: 3, color: '#6366f1', label: 'A', name: 'Vector A (Blue)' };
        // Vector B: starts at (0,0), ends at (-2, 4)
        this.vecB = { x: -2, y: 4, color: '#a855f7', label: 'B', name: 'Vector B (Purple)' };

        // Drag state
        this.activeHandle = null; // 'A' or 'B'
        this.isDragging = false;
        this.dragRadius = 12; // hit test radius in pixels

        this.init();
    }

    init() {
        this.resize();
        this.setupEventListeners();
        this.draw();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.resize();
            this.draw();
        });
    }

    resize() {
        // Set canvas resolution equal to bounding container
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height || 400;
        
        // Put origin in the absolute center
        this.origin.x = this.canvas.width / 2;
        this.origin.y = this.canvas.height / 2;
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.onMouseUp());
        
        // Touch support for tablets/mobile
        this.canvas.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
            e.preventDefault();
        }, { passive: false });
        
        this.canvas.addEventListener('touchend', () => {
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });
    }

    // Convert grid units to pixel coordinates
    gridToPixel(gridX, gridY) {
        return {
            x: this.origin.x + (gridX * this.gridSize),
            y: this.origin.y - (gridY * this.gridSize) // Canvas y-axis points down, so subtract
        };
    }

    // Convert pixel coordinates to grid units
    pixelToGrid(pixelX, pixelY) {
        return {
            x: Math.round((pixelX - this.origin.x) / this.gridSize),
            y: Math.round((this.origin.y - pixelY) / this.gridSize)
        };
    }

    // Calculate magnitude and angle of a vector
    getVectorStats(vec) {
        const magnitude = Math.sqrt(vec.x * vec.x + vec.y * vec.y).toFixed(1);
        // Calculate angle in degrees (standard unit counterclockwise from positive x-axis)
        let angle = Math.round(Math.atan2(vec.y, vec.x) * (180 / Math.PI));
        if (angle < 0) angle += 360;
        return { magnitude, angle };
    }

    // Reset vectors to default positions
    reset() {
        this.vecA = { x: 4, y: 3, color: '#6366f1', label: 'A', name: 'Vector A (Blue)' };
        this.vecB = { x: -2, y: 4, color: '#a855f7', label: 'B', name: 'Vector B (Purple)' };
        this.draw();
        this.triggerUpdate();
    }

    triggerUpdate() {
        if (this.onChange) {
            const statsA = this.getVectorStats(this.vecA);
            const statsB = this.getVectorStats(this.vecB);
            
            // Resultant vector stats
            const vecSum = { x: this.vecA.x + this.vecB.x, y: this.vecA.y + this.vecB.y };
            const statsSum = this.getVectorStats(vecSum);

            this.onChange({
                vecA: { ...this.vecA, ...statsA },
                vecB: { ...this.vecB, ...statsB },
                vecSum: { ...vecSum, ...statsSum }
            });
        }
    }

    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Check if mouse is clicking near the tip of Vector A or Vector B
        const posA = this.gridToPixel(this.vecA.x, this.vecA.y);
        const posB = this.gridToPixel(this.vecB.x, this.vecB.y);

        const distA = Math.hypot(mouseX - posA.x, mouseY - posA.y);
        const distB = Math.hypot(mouseX - posB.x, mouseY - posB.y);

        if (distA < this.dragRadius) {
            this.activeHandle = 'A';
            this.isDragging = true;
        } else if (distB < this.dragRadius) {
            this.activeHandle = 'B';
            this.isDragging = true;
        }
    }

    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Set cursor to pointer if hovering over handles
        const posA = this.gridToPixel(this.vecA.x, this.vecA.y);
        const posB = this.gridToPixel(this.vecB.x, this.vecB.y);
        const distA = Math.hypot(mouseX - posA.x, mouseY - posA.y);
        const distB = Math.hypot(mouseX - posB.x, mouseY - posB.y);

        if (distA < this.dragRadius || distB < this.dragRadius) {
            this.canvas.style.cursor = 'grab';
        } else {
            this.canvas.style.cursor = 'crosshair';
        }

        if (this.isDragging && this.activeHandle) {
            this.canvas.style.cursor = 'grabbing';
            const gridPos = this.pixelToGrid(mouseX, mouseY);
            
            // Constrain vectors to a max length/size (e.g., 10 units max grid width)
            const maxRadius = 10;
            const currentDistance = Math.hypot(gridPos.x, gridPos.y);
            if (currentDistance > maxRadius) {
                const ratio = maxRadius / currentDistance;
                gridPos.x = Math.round(gridPos.x * ratio);
                gridPos.y = Math.round(gridPos.y * ratio);
            }

            if (this.activeHandle === 'A') {
                this.vecA.x = gridPos.x;
                this.vecA.y = gridPos.y;
            } else if (this.activeHandle === 'B') {
                this.vecB.x = gridPos.x;
                this.vecB.y = gridPos.y;
            }

            this.draw();
            this.triggerUpdate();
        }
    }

    onMouseUp() {
        this.isDragging = false;
        this.activeHandle = null;
    }

    // Core Drawing Loop
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawGrid();
        this.drawAxes();

        // 1. Draw Vector A (starting at origin)
        const tipA = this.gridToPixel(this.vecA.x, this.vecA.y);
        this.drawArrow(this.origin.x, this.origin.y, tipA.x, tipA.y, this.vecA.color, 4);
        
        // 2. Draw Vector B (shown at origin in light grey, and positioned head-to-tail for addition)
        const tipBOrigin = this.gridToPixel(this.vecB.x, this.vecB.y);
        this.drawArrow(this.origin.x, this.origin.y, tipBOrigin.x, tipBOrigin.y, this.vecB.color + '44', 3, true); // dashed

        // Vector B tail at Vector A head (graphical addition)
        const tipBAdded = this.gridToPixel(this.vecA.x + this.vecB.x, this.vecA.y + this.vecB.y);
        this.drawArrow(tipA.x, tipA.y, tipBAdded.x, tipBAdded.y, this.vecB.color, 4);

        // 3. Draw Resultant Vector A + B (from origin to tip of shifted Vector B)
        this.drawArrow(this.origin.x, this.origin.y, tipBAdded.x, tipBAdded.y, '#f59e0b', 5);

        // Draw labels
        this.drawText('A', tipA.x / 2 + this.origin.x / 2 - 10, tipA.y / 2 + this.origin.y / 2 - 10, this.vecA.color);
        this.drawText('B', tipBAdded.x / 2 + tipA.x / 2 + 10, tipBAdded.y / 2 + tipA.y / 2 - 10, this.vecB.color);
        this.drawText('A + B (Resultant)', tipBAdded.x / 2 + this.origin.x / 2 - 20, tipBAdded.y / 2 + this.origin.y / 2 + 20, '#f59e0b');

        // Draw Interactive Handles (Circles at vector heads)
        this.drawHandle(tipA.x, tipA.y, this.vecA.color);
        this.drawHandle(tipBOrigin.x, tipBOrigin.y, this.vecB.color + 'aa'); // handle at origin tip too
        this.drawHandle(tipBAdded.x, tipBAdded.y, this.vecB.color);
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        this.ctx.lineWidth = 1;

        // Vertical Grid lines
        for (let x = this.origin.x % this.gridSize; x < this.canvas.width; x += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        // Horizontal Grid lines
        for (let y = this.origin.y % this.gridSize; y < this.canvas.height; y += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawAxes() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.lineWidth = 2;

        // X Axis
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.origin.y);
        this.ctx.lineTo(this.canvas.width, this.origin.y);
        this.ctx.stroke();

        // Y Axis
        this.ctx.beginPath();
        this.ctx.moveTo(this.origin.x, 0);
        this.ctx.lineTo(this.origin.x, this.canvas.height);
        this.ctx.stroke();

        // Origin Dot
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.beginPath();
        this.ctx.arc(this.origin.x, this.origin.y, 4, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawArrow(fromX, fromY, toX, toY, color, width = 3, dashed = false) {
        this.ctx.save();
        this.ctx.strokeStyle = color;
        this.ctx.fillStyle = color;
        this.ctx.lineWidth = width;

        if (dashed) {
            this.ctx.setLineDash([4, 4]);
        }

        // Draw line
        this.ctx.beginPath();
        this.ctx.moveTo(fromX, fromY);
        this.ctx.lineTo(toX, toY);
        this.ctx.stroke();

        this.ctx.restore();

        // Draw arrowhead
        const angle = Math.atan2(toY - fromY, toX - fromX);
        const headLength = 12 + width; // scale arrowhead size based on vector width

        this.ctx.save();
        this.ctx.fillStyle = color;
        this.ctx.translate(toX, toY);
        this.ctx.rotate(angle);
        
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(-headLength, -headLength / 2);
        this.ctx.lineTo(-headLength * 0.8, 0);
        this.ctx.lineTo(-headLength, headLength / 2);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.restore();
    }

    drawHandle(x, y, color) {
        this.ctx.fillStyle = '#1e293b';
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 3;
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, 7, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
    }

    drawText(text, x, y, color) {
        this.ctx.fillStyle = color;
        this.ctx.font = 'bold 12px Outfit, sans-serif';
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 4;
        this.ctx.fillText(text, x, y);
        this.ctx.shadowBlur = 0; // reset
    }
}
