const base = process.env.APP_SCRIPT_BASE;
const key = process.env.APP_SCRIPT_KEY;

function ensureConfigured() {
  if (!base || !key) {
    throw new Error("APP_SCRIPT_BASE and APP_SCRIPT_KEY must be set on the server");
  }
}

function buildUrl(params = {}) {
  const url = new URL(base);
  url.searchParams.set("key", key);
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    url.searchParams.set(k, String(v));
  });
  return url.toString();
}

export async function callAppScript({ action, params = {}, method = "GET", body } = {}) {
  ensureConfigured();
  const url = buildUrl({ action, ...params });
  const init = {
    method,
    headers: {}
  };
  if (body) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apps Script error (${res.status}): ${text}`);
  }
  return await res.json();
}
