"use stirct"

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
ctx.fillReact(50, 500, 40, 40);


document.querySelectorAll("button");

// Netistä otettu koodimalli, joka käsittelee pelimekaniikkaa.
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function gameLoop() {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.height);
    // Pelikoodi menee tässä.
    
    requestAnimationFrame(gameLoop); // Pyörittää pelin looppia. 
} 
gameLoop();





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