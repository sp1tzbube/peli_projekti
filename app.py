import json
import os
import threading
from datetime import datetime

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

#---> Settings
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DATA_FILE = os.path.join(DATA_DIR, "scores.json")

MAX_NAME_LENGTH = 15
MAX_SCORE = 1_000_000          # sanity limit, protects against broken requests
LEADERBOARD_SIZE = 10

# Only one request at a time may read/modify the JSON file.
file_lock = threading.Lock()

# On Vercel the disk is read-only, so the same JSON data is kept in Upstash Redis.
# Locally (no Redis variables set) the data/scores.json file is used as before.
REDIS_KEY = "moomin:data"
REDIS_URL = os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL")
REDIS_TOKEN = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN")

redis = None
if REDIS_URL and REDIS_TOKEN:
    from upstash_redis import Redis
    redis = Redis(url=REDIS_URL, token=REDIS_TOKEN)


# ---> Data storage helpers
# ---------------------------------------------------------------------------
def empty_data():
    #Return the structure of an empty data file.
    return {"players": {}, "scores": []}


def load_data():
    
    #Read all game data (from Redis on Vercel, otherwise from the JSON file).
    if redis:
        raw = redis.get(REDIS_KEY)
        data = json.loads(raw) if raw else empty_data()
        data.setdefault("players", {})
        data.setdefault("scores", [])
        return data

    if not os.path.exists(DATA_FILE):
        return empty_data()
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, OSError):

        # Broken or unreadable file -> start from scratch instead of crashing.
        return empty_data()
    data.setdefault("players", {})
    data.setdefault("scores", [])
    return data


def save_data(data):

    #Write data to a temporary file first, then replace the real file.
    #This way the file is never left half-written.
    #On Vercel the data goes to Redis instead.

    if redis:
        redis.set(REDIS_KEY, json.dumps(data, ensure_ascii=False))
        return

    os.makedirs(DATA_DIR, exist_ok=True)
    tmp_path = DATA_FILE + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, DATA_FILE)


def clean_name(raw_name):

    #Trim the player name and check that it is valid. Returns None if not.
    if not isinstance(raw_name, str):
        return None
    name = raw_name.strip()
    if not name or len(name) > MAX_NAME_LENGTH:
        return None
    return name


def player_key(name):

    #Players are identified case-insensitively: "Anna" and "anna" are the same.
    return name.casefold()


def ranked_players(data):

    #All players sorted by their best score (highest first).
    #Each player appears only once, with their personal best.

    players = [
        {
            "name": p.get("name", key),
            "score": p["best"],
            "date": p.get("bestDate", ""),
        }
        for key, p in data["players"].items()
        if p["games"] > 0
    ]
    
    # Same score -> whoever reached it first is higher
    return sorted(players, key=lambda p: (-p["score"], p["date"]))


def build_leaderboard(data):

    #Return the top LEADERBOARD_SIZE players (one entry per player).
    return ranked_players(data)[:LEADERBOARD_SIZE]


#---> Routes
# ---------------------------------------------------------------------------
@app.route("/")
def index():
    #The game page
    return render_template("index.html")


@app.route("/api/score", methods=["POST"])
def post_score():

    """
    Save the result of a finished game.

    Expects JSON: {"name": "Anna", "score": 1234}
    The result is always added to the game history, but the leaderboard
    keeps only each player's personal best (no duplicate names).
    Returns the player's updated stats and their place on the leaderboard.

    """

    body = request.get_json(silent=True) or {}

    name = clean_name(body.get("name"))
    if name is None:
        return jsonify({"error": f"Nimen pituuden täytyy olla 1–{MAX_NAME_LENGTH} merkkiä."}), 400

    score = body.get("score")

    # bool is a subclass of int in Python, so exclude it explicitly
    if not isinstance(score, int) or isinstance(score, bool) or not 0 <= score <= MAX_SCORE:
        return jsonify({"error": "Pisteiden täytyy olla kokonaisluku."}), 400

    with file_lock:
        data = load_data()
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        # 1) Add the result to the history of all games
        data["scores"].append({"name": name, "score": score, "date": now})

        # 2) Update the player's own statistics (one record per player)
        key = player_key(name)
        player = data["players"].get(key, {"name": name, "best": 0, "games": 0, "bestDate": ""})
        is_new_record = player["games"] == 0 or score > player["best"]
        if is_new_record:
            player["best"] = score
            player["bestDate"] = now
        player["games"] += 1
        player["name"] = name  # keep the latest spelling of the name
        data["players"][key] = player

        save_data(data)

        # 3) Player's place on the leaderboard (based on their best score)
        ranking = ranked_players(data)
        rank = next(i for i, p in enumerate(ranking, start=1) if player_key(p["name"]) == key)

    return jsonify({
        "name": name,
        "score": score,
        "best": player["best"],
        "games": player["games"],
        "newRecord": is_new_record,
        "rank": rank,
    }), 201


@app.route("/api/leaderboard", methods=["GET"])
def get_leaderboard():

    #Return the top results.

    with file_lock:
        data = load_data()

    return jsonify({"leaderboard": build_leaderboard(data)})


@app.route("/api/player/<name>", methods=["GET"])
def get_player(name):

    #Return stats for one player. Unknown players get zeros.

    clean = clean_name(name)
    if clean is None:
        return jsonify({"error": "Virheellinen nimi."}), 400

    with file_lock:
        data = load_data()

    player = data["players"].get(player_key(clean), {"name": clean, "best": 0, "games": 0})
    return jsonify({"name": player["name"], "best": player["best"], "games": player["games"]})


if __name__ == "__main__":
    app.run(debug=True)