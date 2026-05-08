// game.js — Main game loop and state management

import { Player } from "./player.js";
import { ObstacleManager } from "./obstacles.js";
import { Background } from "./background.js";
import { aabbCollides } from "./collision.js";
import { THEMES } from "./themes.js";
import { saveScore, fetchLeaderboard } from "./api.js";

const STATE = { START: "start", PLAYING: "playing", GAMEOVER: "gameover" };

export class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext("2d");

        this.state = STATE.START;
        this.themeName = "night";
        this.theme = THEMES[this.themeName];

        this.score = 0;
        this.highScore = parseInt(localStorage.getItem("hs") || "0");
        this.speed = 5.5;
        this.baseSpeed = 5.5;
        this.frame = 0;
        this.username = "Player";
        this.leaderboard = [];
        this.showLeaderboard = false;
        this.submitting = false;
        this.submitted = false;

        // UI state
        this.hoverRestart = false;
        this.hoverLeaderboard = false;
        this.hoverTheme = false;

        this._resize();
        this._initObjects();
        this._bindInput();
        window.addEventListener("resize", () => { this._resize(); this._initObjects(); });

        this._loop();
    }

    _resize() {
        const dpr = window.devicePixelRatio || 1;
        const w = Math.min(window.innerWidth, 900);
        const h = Math.min(window.innerHeight, 440);
        this.canvas.style.width = w + "px";
        this.canvas.style.height = h + "px";
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
        this.ctx.scale(dpr, dpr);
        this.W = w;
        this.H = h;
    }

    _initObjects() {
        this.player = new Player({ width: this.W, height: this.H });
        this.obstacleManager = new ObstacleManager({ width: this.W, height: this.H });
        this.background = new Background({ width: this.W, height: this.H });
    }

    _bindInput() {
        const jump = (e) => {
            if (e.code === "Space" || e.type === "touchstart") {
                e.preventDefault();
                if (this.state === STATE.START) {
                    this._startGame();
                } else if (this.state === STATE.PLAYING) {
                    this.player.jump();
                } else if (this.state === STATE.GAMEOVER) {
                    this._restart();
                }
            }
        };

        window.addEventListener("keydown", jump);
        this.canvas.addEventListener("touchstart", jump, { passive: false });

        this.canvas.addEventListener("mousemove", (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            this.mouseX = mx;
            this.mouseY = my;
        });

        this.canvas.addEventListener("click", (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if (this.state === STATE.GAMEOVER) {
                if (this._inRestartBtn(mx, my)) this._restart();
                if (this._inLeaderboardBtn(mx, my)) this._toggleLeaderboard();
            }
            if (this._inThemeBtn(mx, my)) this._toggleTheme();
        });
    }

    _startGame() {
        this.state = STATE.PLAYING;
        this.score = 0;
        this.speed = this.baseSpeed;
        this.frame = 0;
        this.submitted = false;
        this.submitting = false;
        this.showLeaderboard = false;
    }

    _restart() {
        this._initObjects();
        this._startGame();
    }

    _toggleTheme() {
        this.themeName = this.themeName === "night" ? "day" : "night";
        this.theme = THEMES[this.themeName];
    }

    _toggleLeaderboard() {
        this.showLeaderboard = !this.showLeaderboard;
        if (this.showLeaderboard) {
            fetchLeaderboard().then(data => { this.leaderboard = data; });
        }
    }

    _gameOver() {
        this.state = STATE.GAMEOVER;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem("hs", this.highScore);
        }
        if (!this.submitted && !this.submitting) {
            this.submitting = true;
            saveScore(this.username, this.score).then(() => {
                this.submitted = true;
                this.submitting = false;
                fetchLeaderboard().then(data => { this.leaderboard = data; });
            });
        }
    }

    // ─── Regions ─────────────────────────────────────────────────────────────
    _inRestartBtn(mx, my) {
        const { cx, btnY } = this._btnCoords();
        return mx >= cx - 80 && mx <= cx + 80 && my >= btnY && my <= btnY + 42;
    }
    _inLeaderboardBtn(mx, my) {
        const { cx, btnY } = this._btnCoords();
        return mx >= cx - 80 && mx <= cx + 80 && my >= btnY + 56 && my <= btnY + 98;
    }
    _inThemeBtn(mx, my) {
        return mx >= this.W - 60 && mx <= this.W - 10 && my >= 10 && my <= 46;
    }
    _btnCoords() {
        return { cx: this.W / 2, btnY: this.H / 2 + 20 };
    }

    // ─── Update ───────────────────────────────────────────────────────────────
    _update() {
        this.frame++;
        // Speed scaling: +0.001 per frame
        this.speed = this.baseSpeed + this.frame * 0.0018;

        this.background.update(this.speed);
        this.player.update(this.speed);
        this.obstacleManager.update(this.speed, this.theme);

        // Score based on frames survived
        this.score = Math.floor(this.frame / 6);

        // Collision detection
        const ph = this.player.getHitbox();
        for (const obs of this.obstacleManager.obstacles) {
            if (aabbCollides(ph, obs.getHitbox())) {
                this._gameOver();
                return;
            }
        }
    }

    // ─── Draw ─────────────────────────────────────────────────────────────────
    _draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.W, this.H);

        this.background.draw(ctx, this.theme, this.frame);

        if (this.state !== STATE.START) {
            this.obstacleManager.draw(ctx, this.theme);
            this.player.draw(ctx, this.theme);
        }

        this._drawHUD();

        if (this.state === STATE.START)    this._drawStartScreen();
        if (this.state === STATE.GAMEOVER) this._drawGameOverScreen();

        this._drawThemeToggle();
    }

    _drawHUD() {
        if (this.state !== STATE.PLAYING) return;
        const ctx = this.ctx;

        // Score pill
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.roundRect(this.W - 148, 12, 136, 34, 17);
        ctx.fill();

        ctx.fillStyle = this.theme.scoreColor;
        ctx.font = "bold 18px 'Courier New', monospace";
        ctx.textAlign = "right";
        ctx.fillText(`${this.score}`, this.W - 20, 34);

        ctx.fillStyle = this.theme.ui.scoreLabel;
        ctx.font = "11px 'Courier New', monospace";
        ctx.textAlign = "left";
        ctx.fillText("SCORE", this.W - 144, 34);
        ctx.restore();

        // High score
        if (this.highScore > 0) {
            ctx.save();
            ctx.fillStyle = "rgba(0,0,0,0.18)";
            ctx.beginPath();
            ctx.roundRect(this.W - 148, 52, 136, 28, 14);
            ctx.fill();
            ctx.fillStyle = this.theme.ui.scoreLabel;
            ctx.font = "11px 'Courier New', monospace";
            ctx.textAlign = "left";
            ctx.fillText("BEST", this.W - 144, 70);
            ctx.fillStyle = this.theme.scoreColor;
            ctx.font = "bold 14px 'Courier New', monospace";
            ctx.textAlign = "right";
            ctx.fillText(`${this.highScore}`, this.W - 20, 70);
            ctx.restore();
        }

        // Speed indicator
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.roundRect(16, 12, 100, 28, 14);
        ctx.fill();
        const speedLevel = Math.floor((this.speed - this.baseSpeed) / 0.5) + 1;
        ctx.fillStyle = this.theme.ui.scoreLabel;
        ctx.font = "10px 'Courier New', monospace";
        ctx.textAlign = "left";
        ctx.fillText("SPEED  LVL " + speedLevel, 26, 30);
        ctx.restore();
    }

    _drawStartScreen() {
        const ctx = this.ctx;
        const cx = this.W / 2, cy = this.H / 2;
        const t = this.theme.ui;

        // Overlay
        ctx.fillStyle = t.overlay;
        ctx.fillRect(0, 0, this.W, this.H);

        // Title
        ctx.save();
        ctx.fillStyle = t.title;
        ctx.font = "bold 52px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.letterSpacing = "4px";
        ctx.fillText("RUNNER-X", cx, cy - 60);

        // Subtitle
        ctx.fillStyle = t.subtitle;
        ctx.font = "13px 'Courier New', monospace";
        ctx.fillText("ENDLESS RUNNER  //  SURVIVE AS LONG AS YOU CAN", cx, cy - 28);

        // Username display
        ctx.fillStyle = t.subtitle;
        ctx.font = "12px 'Courier New', monospace";
        ctx.fillText("PILOT: " + this.username.toUpperCase(), cx, cy + 8);

        // Start prompt pulse
        const pulse = 0.5 + Math.sin(this.frame * 0.06) * 0.5;
        ctx.globalAlpha = 0.4 + pulse * 0.6;
        ctx.fillStyle = t.button;
        ctx.beginPath();
        ctx.roundRect(cx - 120, cy + 28, 240, 46, 23);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = t.buttonText;
        ctx.font = "bold 15px 'Courier New', monospace";
        ctx.fillText("PRESS SPACE TO LAUNCH", cx, cy + 57);

        // Controls hint
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = t.subtitle;
        ctx.font = "11px 'Courier New', monospace";
        ctx.fillText("SPACE / TAP  —  JUMP  (DOUBLE JUMP ENABLED)", cx, cy + 100);

        ctx.restore();
    }

    _drawGameOverScreen() {
        const ctx = this.ctx;
        const cx = this.W / 2, cy = this.H / 2;
        const { cx: bx, btnY } = this._btnCoords();
        const t = this.theme.ui;
        const mx = this.mouseX || 0, my = this.mouseY || 0;

        // Overlay
        ctx.fillStyle = t.overlay;
        ctx.fillRect(0, 0, this.W, this.H);

        if (this.showLeaderboard) {
            this._drawLeaderboardPanel(ctx, cx, cy, t);
            return;
        }

        // Panel
        ctx.fillStyle = t.panel;
        ctx.strokeStyle = t.border;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 200, cy - 140, 400, 290, 16);
        ctx.fill();
        ctx.stroke();

        // GAME OVER
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 36px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText("GAME OVER", cx, cy - 90);

        // Score
        ctx.fillStyle = t.subtitle;
        ctx.font = "12px 'Courier New', monospace";
        ctx.fillText("FINAL SCORE", cx, cy - 52);
        ctx.fillStyle = t.title;
        ctx.font = "bold 44px 'Courier New', monospace";
        ctx.fillText(this.score, cx, cy - 10);

        // Best
        if (this.score >= this.highScore && this.score > 0) {
            ctx.fillStyle = "#f59e0b";
            ctx.font = "bold 12px 'Courier New', monospace";
            ctx.fillText("NEW BEST!", cx, cy + 18);
        } else {
            ctx.fillStyle = t.subtitle;
            ctx.font = "12px 'Courier New', monospace";
            ctx.fillText("BEST: " + this.highScore, cx, cy + 18);
        }

        // Save status
        ctx.fillStyle = t.subtitle;
        ctx.font = "11px 'Courier New', monospace";
        ctx.fillText(
            this.submitting ? "SAVING SCORE..." : this.submitted ? "SCORE SAVED" : "",
            cx, cy + 38
        );

        // Restart button
        const rHover = this._inRestartBtn(mx, my);
        ctx.fillStyle = rHover ? t.buttonHover : t.button;
        ctx.beginPath();
        ctx.roundRect(bx - 80, btnY, 160, 42, 21);
        ctx.fill();
        ctx.fillStyle = t.buttonText;
        ctx.font = "bold 13px 'Courier New', monospace";
        ctx.fillText("PLAY AGAIN", bx, btnY + 26);

        // Leaderboard button
        const lHover = this._inLeaderboardBtn(mx, my);
        ctx.strokeStyle = lHover ? t.button : t.border;
        ctx.lineWidth = 1.5;
        ctx.fillStyle = "transparent";
        ctx.beginPath();
        ctx.roundRect(bx - 80, btnY + 56, 160, 42, 21);
        ctx.stroke();
        ctx.fillStyle = t.title;
        ctx.font = "bold 13px 'Courier New', monospace";
        ctx.fillText("LEADERBOARD", bx, btnY + 82);
    }

    _drawLeaderboardPanel(ctx, cx, cy, t) {
        const panelW = 360, panelH = 320;
        const px = cx - panelW / 2, py = cy - panelH / 2;

        ctx.fillStyle = t.panel;
        ctx.strokeStyle = t.border;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(px, py, panelW, panelH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = t.title;
        ctx.font = "bold 18px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText("LEADERBOARD", cx, py + 34);

        ctx.strokeStyle = t.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 20, py + 46);
        ctx.lineTo(px + panelW - 20, py + 46);
        ctx.stroke();

        if (this.leaderboard.length === 0) {
            ctx.fillStyle = t.subtitle;
            ctx.font = "13px 'Courier New', monospace";
            ctx.fillText("No scores yet.", cx, cy + 20);
        } else {
            this.leaderboard.forEach((entry, i) => {
                const rowY = py + 68 + i * 24;
                ctx.textAlign = "left";
                ctx.fillStyle = i < 3 ? this.theme.accent : t.subtitle;
                ctx.font = `${i < 3 ? "bold " : ""}12px 'Courier New', monospace`;
                ctx.fillText(`${String(i + 1).padStart(2, "0")}  ${entry.username}`, px + 28, rowY);
                ctx.textAlign = "right";
                ctx.fillText(entry.score, px + panelW - 28, rowY);
            });
        }

        // Back button
        ctx.fillStyle = t.button;
        ctx.beginPath();
        ctx.roundRect(cx - 70, py + panelH - 52, 140, 36, 18);
        ctx.fill();
        ctx.fillStyle = t.buttonText;
        ctx.font = "bold 12px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText("CLOSE", cx, py + panelH - 28);
    }

    _drawThemeToggle() {
        const ctx = this.ctx;
        const mx = this.mouseX || 0, my = this.mouseY || 0;
        const hover = this._inThemeBtn(mx, my);
        const t = this.theme.ui;

        ctx.save();
        ctx.fillStyle = hover ? t.button : "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.roundRect(this.W - 60, 10, 50, 36, 18);
        ctx.fill();

        ctx.fillStyle = this.theme.ui.buttonText;
        ctx.font = "bold 16px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText(this.themeName === "night" ? "DAY" : "NGT", this.W - 35, 33);
        ctx.restore();
    }

    // ─── Loop ─────────────────────────────────────────────────────────────────
    _loop() {
        if (this.state === STATE.PLAYING) {
            this._update();
        } else {
            this.frame++;
        }
        this._draw();
        requestAnimationFrame(() => this._loop());
    }
}
