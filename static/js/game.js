import { Player } from "./player.js";
import { Obstacles } from "./obstacles.js";

const WIDTH = 900;
const HEIGHT = 300;
const GROUND_Y = 255;

const GRAVITY = 2400;        // px/s²
const JUMP_VELOCITY = -800;  // px/s
const SPEED = 380;           // world scroll speed, px/s

export class Game {
 
  constructor(canvas, onScore, onGameOver) {
    this.ctx = canvas.getContext("2d");
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.running = false;
    this.loop = this.loop.bind(this);
  }

  /** Start a new game. */
  start() {
    this.player = { x: 80, y: GROUND_Y - 50, w: 36, h: 50, vy: 0, onGround: true };
    this.rocks = [];
    this.distance = 0;
    this.score = 0;
    this.nextRock = 500;      // pixels until the next rock
    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame(this.loop);
  }

  /** Called when the jump key is pressed. */
  jump() {
    if (this.running && this.player.onGround) {
      this.player.vy = JUMP_VELOCITY;
      this.player.onGround = false;
    }
  }

  /** Main loop: update and draw about 60 times per second. */
  loop(now) {
    if (!this.running) return;
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;

    this.update(dt);
    this.draw();

    if (this.running) requestAnimationFrame(this.loop);
  }

  update(dt) {
    // Score grows with distance
    this.distance += SPEED * dt;
    const newScore = Math.floor(this.distance / 10);
    if (newScore !== this.score) {
      this.score = newScore;
      this.onScore(this.score);
    }

    // Player physics: gravity + landing on the ground
    const p = this.player;
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    if (p.y + p.h >= GROUND_Y) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    // Create new rocks
    this.nextRock -= SPEED * dt;
    if (this.nextRock <= 0) {
      const h = 25 + Math.random() * 15;
      this.rocks.push({ x: WIDTH, y: GROUND_Y - h, w: 30, h });
      this.nextRock = 350 + Math.random() * 400;
    }

    // Move rocks and remove the ones that left the screen
    for (const r of this.rocks) r.x -= SPEED * dt;
    this.rocks = this.rocks.filter((r) => r.x + r.w > 0);

    // Collision -> game over
    for (const r of this.rocks) {
      if (p.x < r.x + r.w && p.x + p.w > r.x && p.y < r.y + r.h && p.y + p.h > r.y) {
        this.running = false;
        this.onGameOver(this.score);
        return;
      }
    }
  }

  draw() {
    const ctx = this.ctx;

    // Sky and ground
    ctx.fillStyle = "#cfe8f6";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#7cb36b";
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    // Player (placeholder rectangle)
    ctx.fillStyle = "#3a7ca5";
    ctx.fillRect(this.player.x, this.player.y, this.player.w, this.player.h);

    // Rocks
    ctx.fillStyle = "#8a8f94";
    for (const r of this.rocks) ctx.fillRect(r.x, r.y, r.w, r.h);
  }
}
