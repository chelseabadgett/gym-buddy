import { callAppScript } from "../../lib/server/appScriptClient";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  const exercise = typeof req.query.exercise === "string" ? req.query.exercise : "";
  if (!exercise) {
    return res.status(400).json({ ok: false, message: "Exercise is required" });
  }
  try {
    const data = await callAppScript({
      action: "suggestions",
      params: { exercise }
    });
    return res.status(200).json(data || {});
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Failed to load suggestions" });
  }
}
