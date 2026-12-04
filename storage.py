import json
import os

DATA_KEY = "moomin:scores"      # key name in Redis
LOCAL_FILE = "scores.json"      # used only when Redis is not configured

# Vercel's Upstash integration sets KV_REST_API_*; Upstash itself uses UPSTASH_REDIS_REST_*
REDIS_URL = os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL")
REDIS_TOKEN = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN")

redis = None
if REDIS_URL and REDIS_TOKEN:
    from upstash_redis import Redis
    redis = Redis(url=REDIS_URL, token=REDIS_TOKEN)


def load_scores():
    """Return the list of all saved results."""
    if redis:
        raw = redis.get(DATA_KEY)
        return json.loads(raw) if raw else []

    if not os.path.exists(LOCAL_FILE):
        return []
    with open(LOCAL_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def save_scores(scores):
    """Save the whole list of results."""
    text = json.dumps(scores, ensure_ascii=False)
    if redis:
        redis.set(DATA_KEY, text)
        return

    with open(LOCAL_FILE, "w", encoding="utf-8") as f:
        f.write(text)
