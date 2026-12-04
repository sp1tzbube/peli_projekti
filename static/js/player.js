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
        this.gravity = gravity;
    }

    // Menetelmä, jota käytetään pelaajan liikkeen päivittämiseen.
    uptade() {
        // Jos pelaaja hyppää,
        // Siirrä pelaajaobjektia ylöspäin.
        if (this.isJumping)
            this.position.add(0, /this.jumpPower);

        // Jos pelaaja on saavuttanut suurimman hyppykorkeuden,
        // Asettaa hyppäämisattribuutti epätodeksi.
        if (this.position.y <= this.groundY - this.jumpHeight)
            this.isJumping = false;

        // Jos pelaaja ei hyppää, mutta myös ei ole maalla.
        // Liikuta pelaaja alas. 
        if (!this.isJumping && !this.isGrounded())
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