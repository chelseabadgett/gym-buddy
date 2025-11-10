import { callAppScript } from "../../lib/server/appScriptClient";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  try {
    const category = typeof req.query.category === "string" ? req.query.category : "All";
    const data = await callAppScript({
      action: "exercises",
      params: { category }
    });
    return res.status(200).json({ ok: true, exercises: data.exercises || [] });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || "Failed to load exercises" });
  }
}
