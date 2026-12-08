import { Player } from "./player.js";
import { Obstacles } from "./obstacles.js";

const WIDTH = 900;
const HEIGHT = 300;
const GROUND_Y = 255;

const START_SPEED = 250;
const MAX_SPEED = 600;
const ACCELERATION = 4;
const MAX_LIVES = 3;
const INVULNERABLE_TIME = 1.5;

export class Game {

  constructor(canvas, callbacks) {
    this.ctx = canvas.getContext("2d");
    this.callbacks = callbacks;
    this.player = new Player(GROUND_Y);
    this.obstacles = new Obstacles(WIDTH, GROUND_Y);
    this.controls = { jump: false, duck: false, left: false, right: false };
    this.running = false;
    this.paused = false;
    this.loop = this.loop.bind(this);
  }

  start() {
    this.player.reset();
    this.obstacles.reset();
    this.controls = { jump: false, duck: false, left: false, right: false };
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.invulnerable = 0;
    this.running = true;
    this.paused = false;
    this.lastFrame = performance.now();
    this.callbacks.onScore(0);
    this.callbacks.onLives(this.lives);
    requestAnimationFrame(this.loop);
  }

  setControl(action, pressed) {
    if (!(action in this.controls)) return;
    if (action === "jump" && !pressed) this.player.releaseJump();
    this.controls[action] = pressed;
  }

  togglePause() {
    if (!this.running) return false;
    this.paused = !this.paused;
    if (!this.paused) {
      this.lastFrame = performance.now();
      requestAnimationFrame(this.loop);
    }
    return this.paused;
  }

  stop() {
    this.running = false;
  }

  loop(now) {
    if (!this.running || this.paused) return;
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;

    this.update(dt);
    this.draw();

    if (this.running) requestAnimationFrame(this.loop);
  }

  get speed() {
    return Math.min(MAX_SPEED, START_SPEED + ACCELERATION * this.time);
  }

  update(dt) {
    this.time += dt;
    const speed = this.speed;

    this.distance += speed * dt;
    const newScore = Math.floor(this.distance / 10);
    if (newScore !== this.score) {
      this.score = newScore;
      this.callbacks.onScore(this.score);
    }

    this.player.update(dt, this.controls);
    this.obstacles.update(dt, speed, this.score);

    if (this.invulnerable > 0) {
      this.invulnerable -= dt;
      return;
    }

    if (this.obstacles.takeHit(this.player.box)) {
      this.lives -= 1;
      this.callbacks.onLives(this.lives);
      if (this.lives <= 0) {
        this.running = false;
        this.callbacks.onGameOver(this.score);
      } else {
        this.invulnerable = INVULNERABLE_TIME;
      }
    }
  }

  draw() {
    const ctx = this.ctx;

    ctx.fillStyle = "#cfe8f6";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#7cb36b";
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    this.obstacles.draw(ctx);

    ctx.save();
    if (this.invulnerable > 0) ctx.globalAlpha = 0.5;
    this.player.draw(ctx, this.distance);
    ctx.restore();
  }
}