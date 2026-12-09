
const UNLOCK = { pillar: 100, bird: 250, stinky: 300, groke: 700 };

const STINKY_EXTRA_SPEED = 0.45;
const STINKY_FRAME_DISTANCE = 40;


const IMAGE_FILES = {
  rock1: "rock1.png", rock2: "rock2.png", rock3: "rock3.png", stump: "stump.png",
  pillar: "pillar.png", bird1: "bird1.png", bird2: "bird2.png",
  groke: "groke.png",
  stinky1: "stinky_1.png", stinky2: "stinky_2.png", stinky3: "stinky_3.png", stinky4: "stinky_4.png",
};
const STINKY_SPRITES = ["stinky1", "stinky2", "stinky3", "stinky4"];
const ROCK_SPRITES = ["rock1", "rock2", "rock3", "stump"];


const HITBOX_INSET = {
  rock:   { top: 0.1,  side: 0.05 },
  pillar: { top: 0.3,  side: 0.15 },
  bird:   { top: 0.15, side: 0.1 },
  groke:  { top: 0.15, side: 0.2 },
  stinky: { top: 0.25, side: 0.15 },
};

function loadImages() {
  const images = {};
  for (const [key, file] of Object.entries(IMAGE_FILES)) {
    const img = new Image();
    img.ready = false;
    img.onload = () => { img.ready = true; };
    img.src = `/static/img/${file}`;
    images[key] = img;
  }
  return images;
}

const random = (min, max) => min + Math.random() * (max - min);
const randomInt = (min, max) => Math.floor(random(min, max + 1));


export function overlaps(a, b, margin = 6) {
  return (
    a.x + margin < b.x + b.w &&
    a.x + a.w - margin > b.x &&
    a.y + margin < b.y + b.h &&
    a.y + a.h - margin > b.y
  );
}

export class Obstacles {

   
  constructor(width, groundY) {
    this.width = width;
    this.groundY = groundY;
    this.images = loadImages();
    this.reset();
  }

  reset() {
    this.list = [];
    this.nextGap = 400;
    this.jumpedOverStinky = 0;
  }

  update(dt, speed, score, playerX = 0) {
    this.nextGap -= speed * dt;
    if (this.nextGap <= 0) {
      this.spawn(score);
      this.nextGap = random(speed * 0.55 + 160, speed * 1.15 + 260);
    }

    for (const o of this.list) {
      o.x -= speed * dt;
      if (o.type === "bird") o.flap += dt;

      if (o.type === "stinky") {
        const ownSpeed = speed * STINKY_EXTRA_SPEED;
        o.x -= ownSpeed * dt;
        o.anim += (speed + ownSpeed) * dt;
        if (!o.passed && o.x + o.w < playerX) {
          o.passed = true;
          this.jumpedOverStinky += 1;
        }
      }
    }
    this.list = this.list.filter((o) => o.x + o.w > 0);
  }

  spawn(score) {
    const types = ["rock"];
    if (score >= UNLOCK.pillar) types.push("pillar");
    if (score >= UNLOCK.bird) types.push("bird", "bird");
    if (score >= UNLOCK.stinky) types.push("stinky");
    if (score >= UNLOCK.groke) types.push("groke");
    const type = types[randomInt(0, types.length - 1)];
    const x = this.width;
    const g = this.groundY;

    if (type === "rock") {
      const sprite = ROCK_SPRITES[randomInt(0, ROCK_SPRITES.length - 1)];
      const h = sprite === "stump" ? 36 : randomInt(26, 32);
      const w = this.widthFor(sprite, h, randomInt(28, 42));
      this.list.push({ type, sprite, x, y: g - h, w, h });
    } else if (type === "pillar") {
      const count = randomInt(1, score >= 500 ? 3 : 2);
      const h = this.images.pillar.ready ? 66 : 52;
      const w = this.widthFor("pillar", h, 22);
      for (let i = 0; i < count; i++) {
        this.list.push({ type, sprite: "pillar", x: x + i * (w + 4), y: g - h, w, h });
      }
    } else if (type === "stinky") {
      const h = 44;
      const w = this.widthFor("stinky1", h, 44);
      this.list.push({ type, x, y: g - h, w, h, anim: 0, passed: false });
    } else if (type === "groke") {
      const h = 60;
      const w = this.widthFor("groke", h, 50);
      this.list.push({ type, sprite: "groke", x, y: g - h, w, h });
    } else {
      const h = this.images.bird1.ready ? 30 : 26;
      const w = this.widthFor("bird1", h, 42);
      this.list.push({ type, x, y: g - 36 - h, w, h, flap: 0 });
    }
  }

  widthFor(key, h, fallbackW) {
    const img = this.images[key];
    return img && img.ready ? Math.round(h * img.naturalWidth / img.naturalHeight) : fallbackW;
  }


  hitboxOf(o) {
    const usesImage = this.imageFor(o);
    const inset = usesImage ? HITBOX_INSET[o.type] : { top: 0, side: 0 };
    return {
      x: o.x + o.w * inset.side,
      y: o.y + o.h * inset.top,
      w: o.w * (1 - 2 * inset.side),
      h: o.h * (1 - inset.top),
    };
  }

 
  imageFor(o) {
    let key = o.sprite;
    if (o.type === "bird") key = Math.floor(o.flap * 6) % 2 === 0 ? "bird1" : "bird2";
    if (o.type === "stinky") key = STINKY_SPRITES[Math.floor(o.anim / STINKY_FRAME_DISTANCE) % STINKY_SPRITES.length];
    const img = this.images[key];
    return img && img.ready ? img : null;
  }

  takeHit(box) {
    const hit = this.list.find((o) => o.type !== "stinky" && overlaps(box, this.hitboxOf(o)));
    if (hit) this.list = this.list.filter((o) => o !== hit);
    return hit || null;
  }

  takeThief(box) {
    const thief = this.list.find((o) => o.type === "stinky" && overlaps(box, this.hitboxOf(o)));
    if (thief) this.list = this.list.filter((o) => o !== thief);
    return thief || null;
  }

  takeJumpedOverStinky() {
    const count = this.jumpedOverStinky;
    this.jumpedOverStinky = 0;
    return count;
  }

  grokeOnScreen() {
    return this.list.find((o) => o.type === "groke") || null;
  }

  draw(ctx) {
    for (const o of this.list) {
      if (o.type === "groke") this.drawFrozenGround(ctx, o);
    }
    for (const o of this.list) {
      const img = this.imageFor(o);
      if (img) ctx.drawImage(img, o.x, o.y, o.w, o.h);
      else if (o.type === "rock") this.drawRock(ctx, o);
      else if (o.type === "pillar") this.drawPillar(ctx, o);
      else if (o.type === "stinky") this.drawStinky(ctx, o);
      else if (o.type === "groke") this.drawGroke(ctx, o);
      else this.drawBird(ctx, o);
    }
  }

  drawFrozenGround(ctx, o) {
    const cx = o.x + o.w / 2;
    const rx = o.w * 1.4;
    const grad = ctx.createRadialGradient(cx, this.groundY + 4, 4, cx, this.groundY + 4, rx);
    grad.addColorStop(0, "rgba(225, 245, 255, 0.95)");
    grad.addColorStop(1, "rgba(200, 230, 250, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, this.groundY + 4, rx, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStinky(ctx, o) {
    ctx.fillStyle = "#333";
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.h / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGroke(ctx, o) {
    ctx.fillStyle = "#6b6f75";
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, 12);
    ctx.fill();
  }

  drawRock(ctx, o) {
    ctx.fillStyle = "#8a8f94";
    ctx.strokeStyle = "#2b2b2b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.h);
    ctx.lineTo(o.x + o.w * 0.2, o.y + o.h * 0.25);
    ctx.lineTo(o.x + o.w * 0.6, o.y);
    ctx.lineTo(o.x + o.w, o.y + o.h * 0.4);
    ctx.lineTo(o.x + o.w, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8fae4f";
    ctx.fillRect(o.x + o.w * 0.35, o.y + o.h * 0.3, o.w * 0.2, 4);
  }

  drawPillar(ctx, o) {
    ctx.fillStyle = "#f2efe2";
    ctx.strokeStyle = "#2b2b2b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#e6b800";
    ctx.beginPath();
    ctx.moveTo(o.x + 4, o.y - 2);
    ctx.lineTo(o.x + 10, o.y - 9);
    ctx.lineTo(o.x + 12, o.y - 3);
    ctx.lineTo(o.x + 18, o.y - 11);
    ctx.stroke();
  }

  drawBird(ctx, o) {
    const wing = Math.sin(o.flap * 14) * 8;
    ctx.strokeStyle = "#34424a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.h / 2 + wing);
    ctx.lineTo(o.x + o.w / 2, o.y + o.h / 2);
    ctx.lineTo(o.x + o.w, o.y + o.h / 2 + wing);
    ctx.stroke();
  }
}