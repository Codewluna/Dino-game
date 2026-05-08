// obstacles.js — Obstacle generation, movement, and rendering

export const OBSTACLE_TYPES = ["cactus", "wall", "spike", "drone"];

export class Obstacle {
    constructor(canvas, speed, theme) {
        this.canvas = canvas;
        this.groundY = Math.floor(canvas.height * 0.80);
        this.type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
        this._configure();
        this.x = canvas.width + 20;
        this.speed = speed;
        this.theme = theme;
    }

    _configure() {
        switch (this.type) {
            case "cactus":
                this.w = 22 + Math.random() * 16;
                this.h = 42 + Math.random() * 28;
                this.y = this.groundY - this.h;
                break;
            case "wall":
                this.w = 18 + Math.random() * 10;
                this.h = 55 + Math.random() * 20;
                this.y = this.groundY - this.h;
                break;
            case "spike":
                this.w = 28 + Math.random() * 16;
                this.h = 30 + Math.random() * 16;
                this.y = this.groundY - this.h;
                break;
            case "drone":
                this.w = 44;
                this.h = 18;
                // Drones fly at mid-height — player must duck (not implemented)
                // or jump over them
                this.y = this.groundY - 85 - Math.random() * 40;
                this.hoverOffset = 0;
                this.hoverDir = 1;
                break;
        }
    }

    update() {
        this.x -= this.speed;
        if (this.type === "drone") {
            this.hoverOffset += 0.05 * this.hoverDir;
            if (Math.abs(this.hoverOffset) > 4) this.hoverDir *= -1;
            this.y += this.hoverDir * 0.3;
        }
    }

    isOffScreen() {
        return this.x + this.w < -10;
    }

    draw(ctx, theme) {
        ctx.save();
        switch (this.type) {
            case "cactus": this._drawCactus(ctx, theme); break;
            case "wall":   this._drawWall(ctx, theme);   break;
            case "spike":  this._drawSpike(ctx, theme);  break;
            case "drone":  this._drawDrone(ctx, theme);  break;
        }
        ctx.restore();
    }

    _drawCactus(ctx, theme) {
        const x = this.x, y = this.y, w = this.w, h = this.h;
        const c = theme.obstacles.cactus;

        // Main stem
        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.roundRect(x + w * 0.35, y, w * 0.3, h, 4);
        ctx.fill();

        // Left arm
        ctx.beginPath();
        ctx.roundRect(x, y + h * 0.25, w * 0.38, h * 0.12, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x, y + h * 0.1, w * 0.1, h * 0.22, 3);
        ctx.fill();

        // Right arm
        ctx.beginPath();
        ctx.roundRect(x + w * 0.62, y + h * 0.35, w * 0.38, h * 0.12, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x + w * 0.9, y + h * 0.18, w * 0.1, h * 0.22, 3);
        ctx.fill();

        // Highlight stripe
        ctx.fillStyle = c.highlight;
        ctx.beginPath();
        ctx.roundRect(x + w * 0.4, y + 4, w * 0.08, h - 8, 2);
        ctx.fill();
    }

    _drawWall(ctx, theme) {
        const x = this.x, y = this.y, w = this.w, h = this.h;
        const c = theme.obstacles.wall;

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, [4, 4, 0, 0]);
        ctx.fill();

        // Brick pattern
        ctx.strokeStyle = c.lines;
        ctx.lineWidth = 1;
        const brickH = 12;
        for (let row = 0; row < Math.floor(h / brickH); row++) {
            const offsetX = (row % 2 === 0) ? 0 : w * 0.5;
            ctx.beginPath();
            ctx.moveTo(x, y + row * brickH);
            ctx.lineTo(x + w, y + row * brickH);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x + offsetX, y + row * brickH);
            ctx.lineTo(x + offsetX, y + (row + 1) * brickH);
            ctx.stroke();
        }

        // Warning stripe on top
        ctx.fillStyle = c.top;
        ctx.fillRect(x, y, w, 4);
    }

    _drawSpike(ctx, theme) {
        const x = this.x, y = this.y, w = this.w, h = this.h;
        const c = theme.obstacles.spike;
        const count = Math.round(w / 10);

        ctx.fillStyle = c.body;
        // Base
        ctx.fillRect(x, y + h * 0.6, w, h * 0.4);

        // Spikes
        for (let i = 0; i < count; i++) {
            const sx = x + (i / count) * w;
            const sw = w / count;
            ctx.beginPath();
            ctx.moveTo(sx, y + h);
            ctx.lineTo(sx + sw * 0.5, y);
            ctx.lineTo(sx + sw, y + h);
            ctx.closePath();
            ctx.fill();
        }

        // Highlight
        ctx.fillStyle = c.highlight;
        for (let i = 0; i < count; i++) {
            const sx = x + (i / count) * w;
            const sw = w / count;
            ctx.beginPath();
            ctx.moveTo(sx + sw * 0.5, y + 2);
            ctx.lineTo(sx + sw * 0.5 + 2, y + h * 0.3);
            ctx.lineTo(sx + sw * 0.5 - 1, y + h * 0.3);
            ctx.closePath();
            ctx.fill();
        }
    }

    _drawDrone(ctx, theme) {
        const x = this.x, y = this.y, w = this.w, h = this.h;
        const c = theme.obstacles.drone;

        // Body
        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.roundRect(x + w * 0.2, y + h * 0.1, w * 0.6, h * 0.8, 5);
        ctx.fill();

        // Wings
        ctx.fillStyle = c.wings;
        ctx.beginPath();
        ctx.roundRect(x, y + h * 0.3, w * 0.22, h * 0.4, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x + w * 0.78, y + h * 0.3, w * 0.22, h * 0.4, 3);
        ctx.fill();

        // Eye/sensor glow
        ctx.fillStyle = c.eye;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        const grd = ctx.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, 12);
        grd.addColorStop(0, c.glow + "88");
        grd.addColorStop(1, c.glow + "00");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, 12, 0, Math.PI * 2);
        ctx.fill();

        // Propellers (small lines)
        ctx.strokeStyle = c.props;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        [x + 8, x + w - 8].forEach(px => {
            ctx.beginPath();
            ctx.moveTo(px - 8, y);
            ctx.lineTo(px + 8, y);
            ctx.stroke();
        });
    }

    getHitbox() {
        const pad = 4;
        return {
            x: this.x + pad,
            y: this.y + pad,
            w: this.w - pad * 2,
            h: this.h - pad * 2,
        };
    }
}


export class ObstacleManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.obstacles = [];
        this.spawnTimer = 0;
        this.spawnInterval = this._randomInterval();
    }

    _randomInterval() {
        return 90 + Math.random() * 80;  // frames between spawns (~1.5–2.8s at 60fps)
    }

    update(speed, theme) {
        this.spawnTimer++;
        if (this.spawnTimer >= this.spawnInterval) {
            this.obstacles.push(new Obstacle(this.canvas, speed, theme));
            this.spawnTimer = 0;
            this.spawnInterval = this._randomInterval();
        }

        this.obstacles.forEach(o => o.update());
        this.obstacles = this.obstacles.filter(o => !o.isOffScreen());
    }

    draw(ctx, theme) {
        this.obstacles.forEach(o => o.draw(ctx, theme));
    }

    reset() {
        this.obstacles = [];
        this.spawnTimer = 0;
        this.spawnInterval = this._randomInterval();
    }
}
