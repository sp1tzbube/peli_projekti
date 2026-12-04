import { Game } from "./game.js";
import { saveScore, getLeaderboard, getPlayer } from "./api.js";


const $ = (id) => document.getElementById(id);

const screens = {
  start: $("start-screen"),
  game: $("game-screen"),
  over: $("over-screen"),
};

const nameInput = $("player-name");
const playerStats = $("player-stats");
const hudScore = $("hud-score");
const hudLives = $("hud-lives");
const pauseOverlay = $("pause-overlay");
const finalScore = $("final-score");
const resultInfo = $("result-info");

let playerName = "";
let currentScreen = "start";


const KEY_ACTIONS = {
  Space: "jump",
  ArrowUp: "jump",
  KeyW: "jump",
  ArrowDown: "duck",
  KeyS: "duck",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};


const game = new Game($("game-canvas"), {
  onScore: (score) => { hudScore.textContent = score; },
  onLives: (lives) => { hudLives.textContent = "♥".repeat(Math.max(0, lives)); },
  onGameOver: handleGameOver,
});


function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle("active", key === name);
  }
  currentScreen = name;
}

function startGame() {
  pauseOverlay.classList.add("hidden");
  showScreen("game");
  game.start();
}

function goToMenu() {
  game.stop();
  showScreen("start");
  refreshStartScreen();
}


 
function renderLeaderboard(listEl, entries, highlightName = "") {
  listEl.innerHTML = "";

  if (entries.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Ei vielä tuloksia – ole ensimmäinen!";
    listEl.appendChild(li);
    return;
  }

  for (const entry of entries) {
    const li = document.createElement("li");
    li.textContent = entry.name;
    // Names are case-insensitive on the server, so compare the same way here
    if (entry.name.toLowerCase() === highlightName.toLowerCase()) li.classList.add("me");

    const score = document.createElement("span");
    score.textContent = entry.score;
    li.appendChild(score);

    listEl.appendChild(li);
  }
}

async function loadLeaderboard(listEl, highlightName) {
  try {
    const entries = await getLeaderboard();
    renderLeaderboard(listEl, entries, highlightName);
  } catch (err) {
    listEl.innerHTML = "";
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Tulostaulukkoa ei voitu ladata.";
    listEl.appendChild(li);
  }
}


async function showPlayerStats(name) {
  if (!name) {
    playerStats.textContent = "";
    return;
  }
  try {
    const stats = await getPlayer(name);
    playerStats.textContent = stats.games > 0
      ? `Tervetuloa takaisin, ${stats.name}! Paras: ${stats.best} (${stats.games} peliä)`
      : `Uusi pelaaja – onnea matkaan, ${stats.name}!`;
  } catch {
    playerStats.textContent = "";
  }
}

function refreshStartScreen() {
  loadLeaderboard($("leaderboard-start"), playerName);
  showPlayerStats(playerName);
}
