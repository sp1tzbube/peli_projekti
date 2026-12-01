"use stirct"
const player_name = prompt("Anna nimesi.");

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

 
