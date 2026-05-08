// background.js — Parallax background rendering

export class Background {
    constructor(canvas) {
        this.canvas = canvas;
        this.stars = this._generateStars(80);
        this.groundDecorX = 0;
        this.cloudX = [canvas.width * 0.2, canvas.width * 0.55, canvas.width * 0.8];
        this.cloudY = [canvas.height * 0.18, canvas.height * 0.12, canvas.height * 0.22];
        this.cloudW = [90, 70, 110];
    }

    _generateStars(count) {
        return Array.from({ length: count }, () => ({
            x: Math.random(),
            y: Math.random() * 0.65,
            r: Math.random() * 1.8 + 0.4,
            alpha: Math.random() * 0.7 + 0.3,
            twinkle: Math.random() * Math.PI * 2,
        }));
    }

    update(speed) {
        this.groundDecorX = (this.groundDecorX - speed * 0.6) % 120;
        this.cloudX = this.cloudX.map(x => {
            x -= speed * 0.18;
            return x < -150 ? this.canvas.width + 100 + Math.random() * 200 : x;
        });
        this.stars.forEach(s => s.twinkle += 0.04);
    }

    draw(ctx, theme, frame) {
        const { width: W, height: H } = this.canvas;
        const groundY = Math.floor(H * 0.80);

        // Sky gradient
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, theme.bg.sky[0]);
        sky.addColorStop(1, theme.bg.sky[1]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, groundY);

        // Stars (night only)
        if (theme.bg.stars) {
            this.stars.forEach(s => {
                const alpha = s.alpha * (0.6 + Math.sin(s.twinkle) * 0.4);
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }

        // Clouds (day only, subtle)
        if (!theme.bg.stars) {
            this.cloudX.forEach((cx, i) => {
                ctx.save();
                ctx.globalAlpha = 0.55;
                ctx.fillStyle = "#ffffff";
                const cw = this.cloudW[i];
                const ch = 22;
                const cy = this.cloudY[i];
                ctx.beginPath();
                ctx.ellipse(cx, cy, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2);
                ctx.ellipse(cx - cw * 0.22, cy + 5, cw * 0.3, ch * 0.4, 0, 0, Math.PI * 2);
                ctx.ellipse(cx + cw * 0.22, cy + 4, cw * 0.3, ch * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }

        // Ground block
        ctx.fillStyle = theme.bg.ground;
        ctx.fillRect(0, groundY, W, H - groundY);

        // Ground line
        ctx.strokeStyle = theme.bg.groundLine;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(W, groundY);
        ctx.stroke();

        // Ground detail dashes
        ctx.strokeStyle = theme.groundDecor;
        ctx.lineWidth = 1.5;
        ctx.lineCap = "round";
        const dashSpacing = 120;
        const startX = ((this.groundDecorX % dashSpacing) - dashSpacing);
        for (let x = startX; x < W + dashSpacing; x += dashSpacing) {
            ctx.beginPath();
            ctx.moveTo(x, groundY + 8);
            ctx.lineTo(x + 30, groundY + 8);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x + 55, groundY + 14);
            ctx.lineTo(x + 75, groundY + 14);
            ctx.stroke();
        }

        // Ground shadow fade
        const groundGrd = ctx.createLinearGradient(0, groundY, 0, groundY + 18);
        groundGrd.addColorStop(0, "rgba(0,0,0,0.13)");
        groundGrd.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = groundGrd;
        ctx.fillRect(0, groundY, W, 18);
    }
}
