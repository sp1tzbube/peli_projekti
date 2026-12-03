import { Game } from "./game.js";
import { saveScore, getLeaderboard } from "./api.js";

const $ = (id) => document.getElementById(id);

let playerName = "";
let currentScreen = "start";

/** Show one screen and hide the others. */
function showScreen(name) {
  for (const screen of ["start", "game", "over"]) {
    $(`${screen}-screen`).classList.toggle("active", screen === name);
  }
  currentScreen = name;
}

/** Load the leaderboard from the server and show it. */
async function showLeaderboard() {
  const list = $("leaderboard");
  list.innerHTML = "";
  const entries = await getLeaderboard();
  for (const entry of entries) {
    const li = document.createElement("li");
    li.textContent = `${entry.name} – ${entry.score}`; // textContent = safe
    list.appendChild(li);
  }
}

const game = new Game(
  $("game-canvas"),
  (score) => { $("score").textContent = score; },
  async (score) => {
    $("final-score").textContent = score;
    showScreen("over");
    await saveScore(playerName, score);
  },
);

function startGame() {
  showScreen("game");
  game.start();
}

// Start form
$("start-form").addEventListener("submit", (event) => {
  event.preventDefault();
  playerName = $("player-name").value.trim();
  if (playerName) startGame();
});

$("again-btn").addEventListener("click", startGame);
$("menu-btn").addEventListener("click", () => {
  showScreen("start");
  showLeaderboard();
});

// Jump with Space or Arrow Up
document.addEventListener("keydown", (event) => {
  if (currentScreen === "game" && (event.code === "Space" || event.code === "ArrowUp")) {
    event.preventDefault();
    game.jump();
  }
});

showLeaderboard();
