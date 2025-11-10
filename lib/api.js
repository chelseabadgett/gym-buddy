async function handle(res) {
  if (!res.ok) {
    let detail = "";
    try { detail = await res.text(); } catch {}
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function getExercises(category = "All") {
  const params = new URLSearchParams({ category });
  const res = await fetch(`/api/exercises?${params}`);
  const json = await handle(res);
  return json.exercises || [];
}

export async function getSuggestions(exercise) {
  const params = new URLSearchParams({ exercise });
  const res = await fetch(`/api/suggestions?${params}`);
  return handle(res); // { chelsea:{...}, ashly:{...}, last?:{...} }
}

export async function saveSet(payload) {
  const res = await fetch(`/api/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handle(res);
}

export async function getRecent(limit = 5) {
  const params = new URLSearchParams({ limit: String(limit) });
  const res = await fetch(`/api/recent?${params}`);
  const json = await handle(res);
  return json.recent || [];
}
