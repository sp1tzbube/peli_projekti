async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Palvelinvirhe (${response.status})`);
  }
  return data;
}

export function saveScore(name, score) {
  return request("/api/score", {
    method: "POST",
    body: JSON.stringify({ name, score }),
  });
}

export async function getLeaderboard() {
  const data = await request("/api/leaderboard");
  return data.leaderboard;
}

export function getPlayer(name) {
  return request(`/api/player/${encodeURIComponent(name)}`);
}
