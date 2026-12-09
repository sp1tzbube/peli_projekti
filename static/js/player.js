"use stirct"

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');

document.querySelectorAll("button");


// Tässä koodissa käsitellään pelin pelattavaa hahmoa ja sen liikkumismekaniikkaa. Edelleen netistä otettu.
const player = {
    x: 50,
    y: canvas.height - 60,
    width: 50, 
    heigth: 50,
    color: "blue",
    velocityY: 0,
    isJumping: false
};

// Koodi käsittelee pelaajan liikkumista.
class Movement {
    constructor(position, groundY, height, jumpPower, jumpHeight, gravity) {
        this.position = position;
        this.height = height;
        this.groundY = groundY; 
        this.jumpPower = jumpPower;
        this.jumpHeight = jumpHeight;
        this.gravity = gravity;
    }

    // Metodi, jota käytetään pelaajan liikkeen päivittämiseen.
    uptade() {
        // Jos pelaaja hyppää, siirrä pelaajaobjektia ylöspäin.
        if (this.isJumping)
            this.position.add(0, -this.jumpPower);

        // Jos pelaaja on saavuttanut suurimman hyppykorkeuden,
        // asettaa hyppäämisattribuutti epätodeksi.
        if (this.position.y <= this.groundY - this.jumpHeight)
            this.isJumping = false;

        // Jos pelaaja ei hyppää, mutta ei myöskään ole maassa,
        // siirrä pelaaja alaspäin. 
        if (!this.isJumping && !this.isGrounded())
            this.position.add(0, this.gravity);

        // Jos pelaaja on saavuttanut maanpinnan tason tai sen alapuolella,
        // siirrä pelaaja alas.
        if (this.position.y >= this.groundY - this.height) {
            this.position.y = this.groundY - this.height;
        }
    }

        // Metodi, joka käynnistää hyppymiskäyttäytymisen.
        jump() {
            if (this.isGrounded())
                this.isJumping = true;
        }

        // Metodi, joka palauttaa arvon true, jos olio on maassa.
        isGrounded() { return this.position.y == this.groundY - this.height;
    }
}

// Tämä koodiosio käsittelee törmäystä.

class Collider {
    constructor(position, w, h) {
        this.position = position;
        this.w = w;
        this.h = h;
    }

    // Metodi, jolla voidaan tarkistaa, 
    // onko törmäyskappale päällekäin toisen törmäyskappaleen kanssa.
    overlaps(other) {
        return this.position.x < other.position.x + other.w
        && this.position.x + this.w > other.position.x
        && this.position.y < other.position.y + other.h
        && this.position.y + this.h > other.position.y;
    }

    // Metodi, joka palauttaa true, jos törmää.
    //menee päällekkäin jonkin törmääjien luettelossa olevan kanssa.
    overlapsWithOthers(others) {
        for (let i = 0; i < others.length; i++)
            if (this.overlaps(others[i]))
                return true;
        return false;
    }
}

// Tämä koodiosio käsittelee pelaajaa.
class Player {
    constructor(position, animator, movement, collider) {
        this.position = position;
        this.animator = animator;
        this.movement = movement;
        this.collider = collider;
    }

    // Metodi, joka päivittää pelaajan liikkumisen ja animaation.
    uptade() {
        this.movement.uptade();
        if (this.movement.isGrounded())
            this.animator.uptade();
    }

    // Metodi, joka piirtää pelaaja olion.
    draw(ctx) {
        ctx.beginPath();
        ctx.drawImage(
            this.animator.getImage(),
            this.position.x,
            this.position.y,
            this.position.w,
            this.position.h
        );
        ctx.closePath();
    }

    
}


// Tämä koodi käsittelee esteitä(kivi). Otettu netistä.(Tämä koodi menee toiseen tiedostoon.)
class Rock {
    constructor(position, no0fParts, w, h) {
        this.position = position;
        this.no0fParts = no0fParts;
        this.w = w;
        this.h = h;    
    }

    draw(ctx){
        for (let i = 0; i < this.no0fParts; i += .3 ) {
            // Leveys ja korkeus.
            const w = this.w / (i + 1);
            const h = this.h / (i + 2);
            
            // x ja y asemat.
            const x = this.position.x + (this.w - w) / 2;
            const y = this.position.y + h;

            ctx.beginPath();
            ctx.rect(x, y, w, h);
            ctx.fill();
            ctx.closePath();
        }
    }

    static create(x, y, w, h, no0fParts) {
        const position = new Point2D(x, y);
        return new Rock(position, no0fParts, w, h);
    }
}


// LISÄTTY: asetukset
const JUMP_POWER = 8;                  // Movement: montako pikseliä ylös joka kuvassa

// Movement mittaa hypyn korkeuden maasta (groundY), ei pelaajan päästä.
// Siksi 166 = noin 110 px hyppy + pelaajan korkeus 56 px.

const JUMP_HEIGHT = 196;               // Movement: korkein kohta maasta laskettuna (140 px hyppy + pelaajan korkeus 56 px)
const GRAVITY = 6;                     // Movement: montako pikseliä alas joka kuvassa
const MOVE_SPEED = 260;                // liike sivuille (px/s)
const MIN_X = 30;
const MAX_X = 320;
const STAND_SIZE = { w: 40, h: 56 };   // osuma-alue seistessä
const DUCK_SIZE = { w: 52, h: 30 };    // osuma-alue kyykyssä
const REAL_GRAVITY = 2400;      // painovoima px/s² (hyppy lasketaan ajan mukaan, ei kuvien)
const FAST_FALL_EXTRA = 3000;   // lisäpainovoima, kun kyykistyy ilmassa
const FRAMES_PER_IMAGE = 6;            // Animator: kuva vaihtuu joka 6. kuvassa (~10 kertaa sekunnissa)

// LISÄTTY: sijainti. Movement kutsuu metodia add(), Collider käyttää x ja y,
// Player.draw() käyttää myös w ja h (piirtokoko).
class Point2D {
    constructor(x, y, w = 0, h = 0) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
    }

    // Siirtää pistettä.
    add(dx, dy) {
        this.x += dx;
        this.y += dy;
    }
}

// LISÄTTY: kuvan lataus. ready kertoo, onko kuva latautunut.
function loadImage(file) {
    const img = new Image();
    img.ready = false;
    img.onload = () => { img.ready = true; };
    img.src = `/static/img/${file}`;
    return img;
}

// LISÄTTY: Animator vaihtaa juoksukuvia. Yllä oleva Player.uptade()
// kutsuu animator.uptade() vain silloin, kun pelaaja on maassa.
class Animator {
    constructor(runImages, jumpImage, duckImages) {
        this.runImages = runImages;
        this.jumpImage = jumpImage;
        this.duckImages = duckImages;
        this.pose = "run";      // "run", "jump" tai "duck"
        this.counter = 0;
        this.index = 0;
    }

    // Seuraava kuva joka FRAMES_PER_IMAGE. kutsulla.
    uptade() {
        this.counter++;
        if (this.counter >= FRAMES_PER_IMAGE) {
            this.counter = 0;
            this.index++;
        }
    }

    // Palauttaa kuvan, joka piirretään nyt (tai null, jos kuvia ei ole ladattu).
    getImage() {
        const ready = (list) => list.filter((img) => img.ready);
        let images = ready(this.runImages);
        if (this.pose === "duck" && ready(this.duckImages).length) images = ready(this.duckImages);
        if (this.pose === "jump" && this.jumpImage.ready) images = [this.jumpImage];
        return images.length ? images[this.index % images.length] : null;
    }
}

// LISÄTTY: tämä luokka yhdistää yllä olevat luokat peliin.
// game.js luo sen näin: new Player(groundY)
class MoominPlayer {
    constructor(groundY) {
        this.groundY = groundY;
        this.runImages = [1, 2, 3, 4, 5, 6].map((i) => loadImage(`player_run_${i}.png`));
        this.duckImages = [1, 2, 3, 4].map((i) => loadImage(`player_duck_${i}.png`));
        this.jumpImage = loadImage("player.png");
        this.reset();
    }

    // Pelaaja alkuun: luodaan Movement, Collider ja Player (yllä olevat luokat).
    reset() {
        const size = STAND_SIZE;
        this.x = 80;                 // osuma-alueen vasen reuna
        this.size = size;
        this.ducking = false;
        this.fallSpeed = 0;

        // Piirtopaikka (Movement liikuttaa tätä ylös ja alas).
        this.position = new Point2D(this.x, this.groundY - size.h, size.w, size.h);
        // Osuma-alueen paikka (Collider).
        this.hitboxPosition = new Point2D(this.x, this.groundY - size.h);

        this.animator = new Animator(this.runImages, this.jumpImage, this.duckImages);
        this.movement = new Movement(this.position, this.groundY, size.h, JUMP_POWER, JUMP_HEIGHT, GRAVITY);
        this.collider = new Collider(this.hitboxPosition, size.w, size.h);
        this.player = new Player(this.position, this.animator, this.movement, this.collider);
    }

    // game.js käyttää tätä törmäyksiin: {x, y, w, h}.
    get box() {
        return {
            x: this.collider.position.x,
            y: this.collider.position.y,
            w: this.collider.w,
            h: this.collider.h,
        };
    }

    // Kutsutaan joka kuvassa. controls = {jump, duck, left, right}.
    update(dt, controls) {
        // Liike sivuille
        if (controls.left) this.x -= MOVE_SPEED * dt;
        if (controls.right) this.x += MOVE_SPEED * dt;
        this.x = Math.max(MIN_X, Math.min(MAX_X, this.x));

        // Hyppy: yllä olevan Movement-luokan metodi
        if (controls.jump) this.movement.jump();

        // Kyykky: pienempi osuma-alue, jalat pysyvät paikallaan
        this.setDucking(controls.duck);
        // Kyykky ilmassa: hyppy loppuu ja pelaaja alkaa pudota
        if (controls.duck && !this.movement.isGrounded()) this.movement.isJumping = false;

        // Pehmeä hyppykaari: Movement liikkuu aina samalla nopeudella, joten ilman tätä
        // pelaaja pysähtyy korkeimmassa kohdassa kuin osuisi kattoon.
        this.smoothJump(controls.duck, dt);

        // Yllä olevan Player-luokan päivitys (liike + animaatio)
        this.player.uptade();

        // Animaation asento
        if (this.ducking) this.animator.pose = "duck";
        else if (!this.movement.isGrounded()) this.animator.pose = "jump";
        else this.animator.pose = "run";

        this.syncPositions();
    }

    // Muuttaa Movementin nopeuksia joka kuvassa oikean fysiikan mukaan.
    // Nopeus lasketaan sekunneissa (dt), joten hyppy on yhtä pitkä
    // 60 Hz:n ja 144 Hz:n näytöllä. Ylös mennessä nopeus pienenee huippua kohti,
    // alas tullessa nopeus kasvaa.
    smoothJump(ducking, dt) {
        if (this.movement.isJumping) {
            const top = this.groundY - JUMP_HEIGHT;
            const left = Math.max(0, this.position.y - top);
            const speedUp = Math.sqrt(2 * REAL_GRAVITY * left);
            this.movement.jumpPower = Math.max(1, speedUp * dt);
            this.movement.gravity = 0;
            this.fallSpeed = 0;
        } else if (!this.movement.isGrounded()) {
            const g = ducking ? REAL_GRAVITY + FAST_FALL_EXTRA : REAL_GRAVITY;
            this.fallSpeed += g * dt;
            this.movement.gravity = this.fallSpeed * dt;
        } else {
            this.fallSpeed = 0;
        }
    }

    // Hyppynäppäin päästettiin irti: hyppy jää matalammaksi,
    // jos pelaaja on jo noussut vähintään puolet hypyn korkeudesta.
    releaseJump() {
        const start = this.groundY - this.size.h;   // y maassa
        const top = this.groundY - JUMP_HEIGHT;     // y korkeimmassa kohdassa
        const halfWay = (start + top) / 2;
        if (this.movement.isJumping && this.position.y <= halfWay) {
            this.movement.isJumping = false;
        }
    }

    // Vaihtaa koon seisovan ja kyykyn välillä. Jalat pysyvät samassa kohdassa.
    setDucking(duck) {
        if (duck === this.ducking) return;
        const bottom = this.position.y + this.size.h;
        this.size = duck ? DUCK_SIZE : STAND_SIZE;
        this.ducking = duck;
        this.position.y = Math.min(bottom - this.size.h, this.groundY - this.size.h);
        this.movement.height = this.size.h;
        this.collider.w = this.size.w;
        this.collider.h = this.size.h;
    }

    // Piirtokoko kuvan omilla mittasuhteilla (kuva ei veny).
    // Osuma-alue on hahmon etuosassa (kasvot), häntä jää taakse.
    syncPositions() {
        const img = this.animator.getImage();
        const h = this.size.h;
        const w = img ? Math.round(h * img.naturalWidth / img.naturalHeight) : this.size.w;
        this.position.h = h;
        this.position.w = w;
        this.position.x = this.x + this.size.w - w + 4;
        this.hitboxPosition.x = this.x;
        this.hitboxPosition.y = this.position.y;
    }

    // Piirtää pelaajan. Jos kuvia ei ole, piirretään yksinkertainen muoto.
    draw(ctx, distance) {
        this.syncPositions();
        if (this.animator.getImage()) {
            this.player.draw(ctx);      // yllä olevan Player-luokan draw()
            return;
        }
        const b = this.box;
        ctx.fillStyle = "#f4efe6";
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 12);
        ctx.fill();
        ctx.stroke();
    }
}

// LISÄTTY: game.js tuo luokan nimellä Player.
// (Yllä oleva Player-luokka on tämän tiedoston sisäinen osa, jota MoominPlayer käyttää.)
export { MoominPlayer as Player };