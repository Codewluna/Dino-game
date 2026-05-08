// player.js — Player character rendering and state

import { PHYSICS, applyGravity } from "./physics.js";

export class Player {
    constructor(canvas) {
        this.canvas = canvas;
        this.w = 36;
        this.h = 52;
        this.x = 90;
        this.groundY = Math.floor(canvas.height * PHYSICS.GROUND_Y_RATIO);
        this.y = this.groundY - this.h;
        this.vy = 0;
        this.isOnGround = true;
        this.jumpCount = 0;         // allow one double-jump
        this.MAX_JUMPS = 2;

        // Animation
        this.legPhase = 0;
        this.legSpeed = 0.22;

        // Trail
        this.trail = [];
    }

    jump() {
        if (this.jumpCount < this.MAX_JUMPS) {
            this.vy = PHYSICS.JUMP_FORCE;
            this.isOnGround = false;
            this.jumpCount++;
        }
    }

    update(speed) {
        // Leg animation
        if (this.isOnGround) {
            this.legPhase += this.legSpeed + speed * 0.003;
        }

        // Store trail positions
        this.trail.push({ x: this.x + this.w / 2, y: this.y + this.h / 2 });
        if (this.trail.length > 6) this.trail.shift();

        // Gravity
        this.vy = applyGravity(this.vy);
        this.y += this.vy;

        // Land
        if (this.y >= this.groundY - this.h) {
            this.y = this.groundY - this.h;
            this.vy = 0;
            this.isOnGround = true;
            this.jumpCount = 0;
        }
    }

    draw(ctx, theme) {
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;

        // Draw speed trail
        this.trail.forEach((pt, i) => {
            const alpha = (i / this.trail.length) * 0.15;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = theme.accent;
            ctx.beginPath();
            ctx.ellipse(pt.x - this.w * 0.4, pt.y, this.w * 0.2, this.h * 0.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        ctx.save();
        ctx.translate(this.x, this.y);

        const c = theme.player;

        // Body
        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.roundRect(6, 10, 24, 28, 6);
        ctx.fill();

        // Head
        ctx.fillStyle = c.head;
        ctx.beginPath();
        ctx.roundRect(7, 0, 22, 20, [8, 8, 4, 4]);
        ctx.fill();

        // Visor
        ctx.fillStyle = c.visor;
        ctx.beginPath();
        ctx.roundRect(11, 4, 14, 10, 4);
        ctx.fill();

        // Visor shine
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath();
        ctx.roundRect(12, 5, 5, 4, 2);
        ctx.fill();

        // Arms — swing while running
        const armSwing = this.isOnGround ? Math.sin(this.legPhase) * 6 : 0;
        ctx.strokeStyle = c.limbs;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";

        // Left arm
        ctx.beginPath();
        ctx.moveTo(6, 16);
        ctx.lineTo(0, 26 + armSwing);
        ctx.stroke();

        // Right arm
        ctx.beginPath();
        ctx.moveTo(30, 16);
        ctx.lineTo(36, 26 - armSwing);
        ctx.stroke();

        // Legs
        const legSwing = Math.sin(this.legPhase) * 9;
        ctx.lineWidth = 6;

        // Left leg
        ctx.beginPath();
        ctx.moveTo(12, 38);
        ctx.lineTo(10 - legSwing, 52);
        ctx.stroke();

        // Right leg
        ctx.beginPath();
        ctx.moveTo(24, 38);
        ctx.lineTo(26 + legSwing, 52);
        ctx.stroke();

        // Chest stripe
        ctx.fillStyle = c.stripe;
        ctx.beginPath();
        ctx.roundRect(12, 14, 12, 3, 2);
        ctx.fill();

        ctx.restore();
    }

    getHitbox() {
        return {
            x: this.x + 6,
            y: this.y + 2,
            w: 24,
            h: this.h - 4,
        };
    }
}
