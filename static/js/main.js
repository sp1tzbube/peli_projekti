// Tuodaan peliluokka ja API-funktiot
import { Game } from "./game.js";
import { saveScore, getLeaderboard, getPlayer } from "./api.js";


const $ = (id) => document.getElementById(id);
// Pelin kolme eri näkymää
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
async function handleGameOver(score) {
  for (const action of ["jump", "duck", "left", "right"]) game.setControl(action, false);

  finalScore.textContent = score;
  resultInfo.textContent = "Tallennetaan tulosta…";
  hideGameOverPicture();   // kuva näytetään vasta, kun tiedetään tulos
  showScreen("over");

  try {
    const result = await saveScore(playerName, score);
    setGameOverPicture(result.newRecord ? "record.png" : "gameover.png");
    resultInfo.textContent = result.newRecord
      ? `Uusi oma ennätys! Sijoituksesi tulostaulukossa: #${result.rank}`
      : `Paras tuloksesi on edelleen ${result.best} · Sijoituksesi: #${result.rank}`;
  } catch (err) {
    setGameOverPicture("gameover.png");
    resultInfo.textContent = `Tulosta ei tallennettu: ${err.message}`;
  }

  loadLeaderboard($("leaderboard-over"), playerName);
}

function hideGameOverPicture() {
  const img = $("gameover-img");
  if (img) img.style.visibility = "hidden";
}

// Molemmat kuvat ladataan heti, jotta ne ovat valmiina pelin lopussa.
for (const file of ["gameover.png", "record.png"]) {
  new Image().src = `/static/img/${file}`;
}

// Näyttää yhden kuvan: surullinen tai iloinen (uusi ennätys).
// Kuva tulee näkyviin vasta, kun uusi kuva on latautunut, joten vanha kuva ei vilahda.
function setGameOverPicture(file) {
  const img = $("gameover-img");
  if (!img) return;
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    img.style.display = "";
    img.style.visibility = "visible";
    img.style.animation = "none";
    void img.offsetWidth;
    img.style.animation = "";
  };
  img.onload = show;
  img.src = `/static/img/${file}`;
  if (img.complete && img.naturalWidth > 0) show();
}


document.addEventListener("keydown", (event) => {
  if (currentScreen !== "game") return;

  if (event.code === "KeyP" || event.code === "Escape") {
    const paused = game.togglePause();
    pauseOverlay.classList.toggle("hidden", !paused);
    return;
  }

  const action = KEY_ACTIONS[event.code];
  if (action) {
    event.preventDefault();
    game.setControl(action, true);
  }
});

document.addEventListener("keyup", (event) => {
  const action = KEY_ACTIONS[event.code];
  if (action) game.setControl(action, false);
});


document.addEventListener("visibilitychange", () => {
  if (document.hidden && currentScreen === "game" && game.running && !game.paused) {
    game.togglePause();
    pauseOverlay.classList.remove("hidden");
  }
});


document.querySelectorAll(".touch-btn").forEach((btn) => {
  const action = btn.dataset.action;
  const press = (e) => { e.preventDefault(); game.setControl(action, true); };
  const release = (e) => { e.preventDefault(); game.setControl(action, false); };

  btn.addEventListener("pointerdown", press);
  btn.addEventListener("pointerup", release);
  btn.addEventListener("pointerleave", release);
  btn.addEventListener("pointercancel", release);
});


$("start-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;
  playerName = name;
  try { localStorage.setItem("moominRunnerName", name); } catch {}
  startGame();
});


nameInput.addEventListener("change", () => showPlayerStats(nameInput.value.trim()));

$("again-btn").addEventListener("click", startGame);
$("menu-btn").addEventListener("click", goToMenu);


try {
  playerName = localStorage.getItem("moominRunnerName") || "";
} catch {
  playerName = "";
}
nameInput.value = playerName;
refreshStartScreen();