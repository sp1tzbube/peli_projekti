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

const STINKY_STEAL_SHARE = 0.1;
const STINKY_STEAL_MIN = 50;
const STINKY_JUMP_BONUS = 25;

const SLOW_TIME = 5;
const SLOW_FACTOR = 0.6;
const DOUBLE_TIME = 10;
const POPUP_TIME = 1.0;

const FRIENDS = {
  slow:   { file: "snufkin.png", label: "♪",  color: "#3f8f4f", bg: "#bfe3b4" },
  life:   { file: "mama.png",    label: "♥",  color: "#d9534f", bg: "#f6c6c4" },
  double: { file: "sniff.png",   label: "×2", color: "#a0522d", bg: "#f1d9b5" },
};
const FRIEND_HEIGHT = 60;
const FRIEND_MIN_GAP = 380;

function loadImage(file) {
  const img = new Image();
  img.ready = false;
  img.onload = () => { img.ready = true; };
  img.src = `/static/img/${file}`;
  return img;
}

export class Game {

  constructor(canvas, callbacks) {
    this.ctx = canvas.getContext("2d");
    this.callbacks = callbacks;
    this.player = new Player(GROUND_Y);
    this.obstacles = new Obstacles(WIDTH, GROUND_Y);
    this.friendImages = {};
    for (const [type, info] of Object.entries(FRIENDS)) this.friendImages[type] = loadImage(info.file);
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
    this.scoreBonus = 0;
    this.lives = MAX_LIVES;
    this.invulnerable = 0;
    this.friends = [];
    this.nextFriend = 8 + Math.random() * 6;
    this.slowTimer = 0;
    this.doubleTimer = 0;
    this.popups = [];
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
    const base = Math.min(MAX_SPEED, START_SPEED + ACCELERATION * this.time);
    return this.slowTimer > 0 ? base * SLOW_FACTOR : base;
  }

  update(dt) {
    this.time += dt;
    const speed = this.speed;

    this.distance += speed * dt;
    if (this.doubleTimer > 0) this.scoreBonus += (speed * dt) / 10;
    this.refreshScore();

    this.player.update(dt, this.controls);
    this.obstacles.update(dt, speed, this.score, this.player.box.x);
    this.updateFriends(dt, speed);
    this.updateTimers(dt);

    const box = this.player.box;
    const textX = box.x + box.w / 2;
    const textY = box.y - 10;

    for (let i = this.obstacles.takeJumpedOverStinky(); i > 0; i--) {
      this.addBonus(STINKY_JUMP_BONUS, textX, textY);
    }

    if (this.obstacles.takeThief(box)) {
      const stolen = Math.max(STINKY_STEAL_MIN, Math.round(this.score * STINKY_STEAL_SHARE));
      this.addBonus(-stolen, textX, textY);
    }

    if (this.invulnerable > 0) {
      this.invulnerable -= dt;
      return;
    }

    if (this.obstacles.takeHit(box)) {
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

  refreshScore() {
    const newScore = Math.max(0, Math.floor(this.distance / 10 + this.scoreBonus));
    if (newScore !== this.score) {
      this.score = newScore;
      this.callbacks.onScore(this.score);
    }
  }

  addBonus(amount, x, y) {
    const real = Math.max(amount, -this.score);
    this.scoreBonus += real;
    this.refreshScore();
    this.showText(real >= 0 ? `+${real}` : `${real}`, real >= 0 ? "#2e7d32" : "#c62828", x, y);
  }

  showText(text, color, x, y) {
    this.popups.push({ text, color, x, y, t: POPUP_TIME });
  }

  updateFriends(dt, speed) {
    if (this.nextFriend > 0) this.nextFriend -= dt;

    const rightEdgeFree = !this.obstacles.list.some((o) => o.x + o.w > WIDTH - 40);
    if (this.nextFriend <= 0 && rightEdgeFree && this.obstacles.nextGap >= FRIEND_MIN_GAP) {
      this.spawnFriend(WIDTH + this.obstacles.nextGap / 2);
      this.nextFriend = 10 + Math.random() * 8;
    }

    for (const f of this.friends) {
      f.x -= speed * dt;
      f.bob += dt;
    }
    this.friends = this.friends.filter((f) => f.x + f.w > 0);

    const box = this.player.box;
    this.friends = this.friends.filter((f) => {
      const touching = box.x < f.x + f.w && box.x + box.w > f.x && box.y < f.y + f.h && box.y + box.h > f.y;
      if (!touching) return true;
      const textX = box.x + box.w / 2;
      const textY = box.y - 10;
      if (f.type === "life") {
        this.lives = Math.min(MAX_LIVES, this.lives + 1);
        this.callbacks.onLives(this.lives);
        this.showText("+1 ♥", "#c62828", textX, textY);
      } else if (f.type === "double") {
        this.doubleTimer = DOUBLE_TIME;
        this.showText("×2!", "#a0522d", textX, textY);
      } else {
        this.slowTimer = SLOW_TIME;
        this.showText("♪ hidastus", "#2e7d32", textX, textY);
      }
      return false;
    });
  }

  spawnFriend(x) {
    const types = ["slow", "double"];
    if (this.lives < MAX_LIVES) types.push("life", "life");
    const type = types[Math.floor(Math.random() * types.length)];
    const img = this.friendImages[type];
    const h = FRIEND_HEIGHT;
    const w = img.ready ? Math.round(h * img.naturalWidth / img.naturalHeight) : 40;
    this.friends.push({ type, x: x - w / 2, y: GROUND_Y - h, w, h, bob: 0 });
  }

  updateTimers(dt) {
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.doubleTimer > 0) this.doubleTimer -= dt;
    for (const pop of this.popups) {
      pop.t -= dt;
      pop.y -= 40 * dt;
    }
    this.popups = this.popups.filter((pop) => pop.t > 0);
  }

  draw() {
    const ctx = this.ctx;

    ctx.fillStyle = "#cfe8f6";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#7cb36b";
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    for (const f of this.friends) this.drawFriend(ctx, f);
    this.obstacles.draw(ctx);

    ctx.save();
    if (this.invulnerable > 0) ctx.globalAlpha = 0.5;
    this.player.draw(ctx, this.distance);
    ctx.restore();

    const groke = this.obstacles.grokeOnScreen();
    if (groke) {
      const closeness = 1 - Math.min(1, Math.abs(groke.x - this.player.box.x) / WIDTH);
      ctx.fillStyle = `rgba(120, 170, 230, ${0.08 + 0.17 * closeness})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    if (this.slowTimer > 0) {
      ctx.fillStyle = "rgba(120, 200, 120, 0.12)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    this.drawPopups(ctx);
    this.drawEffects(ctx);
  }

  drawFriend(ctx, f) {
    const info = FRIENDS[f.type];
    const img = this.friendImages[f.type];
    const hop = Math.abs(Math.sin(f.bob * 5)) * 4;

    ctx.fillStyle = "rgba(255, 240, 150, 0.55)";
    ctx.beginPath();
    ctx.ellipse(f.x + f.w / 2, GROUND_Y + 2, f.w * 0.7, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img.ready) {
      ctx.drawImage(img, f.x, f.y - hop, f.w, f.h);
      return;
    }
    const cx = f.x + f.w / 2;
    const cy = f.y - hop + f.h / 2;
    ctx.fillStyle = info.bg;
    ctx.beginPath();
    ctx.arc(cx, cy, f.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = info.color;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(info.label, cx, cy);
  }

  drawPopups(ctx) {
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.min(1, pop.t / (POPUP_TIME * 0.5));
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fff";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  drawEffects(ctx) {
    const parts = [];
    if (this.slowTimer > 0) parts.push(`♪ Hidastus ${Math.ceil(this.slowTimer)} s`);
    if (this.doubleTimer > 0) parts.push(`×2 pisteet ${Math.ceil(this.doubleTimer)} s`);
    if (!parts.length) return;
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff";
    ctx.strokeText(parts.join("   "), 12, 10);
    ctx.fillStyle = "#2b3a42";
    ctx.fillText(parts.join("   "), 12, 10);
  }
}
