import { callAppScript } from "../../lib/server/appScriptClient";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  const limit = Number.parseInt(req.query.limit ?? "5", 10);
  try {
    const data = await callAppScript({
      action: "recent",
      params: { limit: Number.isNaN(limit) ? 5 : limit }
    });
    return res.status(200).json({ ok: true, recent: data.recent || [] });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Failed to load recent sessions" });
  }
}
