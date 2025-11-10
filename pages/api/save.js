import { callAppScript } from "../../lib/server/appScriptClient";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  try {
    const payload = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
    if (!payload || !payload.exercise) {
      return res.status(400).json({ ok: false, message: "Missing payload" });
    }
    const data = await callAppScript({
      action: "save",
      method: "POST",
      body: payload
    });
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Failed to save set" });
  }
}
