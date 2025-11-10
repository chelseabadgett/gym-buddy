"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecent } from "../lib/api";

const DAY_COLORS = {
  "Arms":   "#5aa9ff",
  "Legs":   "#27c281",
  "Back/Core": "#ffba49",
  "All":    "#a78bfa"
};

export default function DayPicker() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0,10));
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    getRecent(5).then(setRecent).catch(()=>setRecent([]));
  }, []);

  const tile = (label) => (
    <Link key={label} href={`/session?day=${encodeURIComponent(label)}&date=${date}`} className="tile">
      {label}
    </Link>
  );

  const formatExercises = (list = []) => {
    if (!list.length) return "No exercises logged";
    const trimmed = list.slice(0, 2);
    const more = list.length - trimmed.length;
    return more > 0 ? `${trimmed.join(" • ")} +${more} more` : trimmed.join(" • ");
  };

  return (
    <div className="wrap">
      <div className="card">
        <h1>Gym Buddy</h1>

        <label>Date</label>
        <input type="date" value={date} onChange={(e)=>setDate(e.target.value)} />

        <h2 className="mt">What day is it?</h2>
        <div className="grid">
          {["Arms","Legs","Back/Core","All"].map(tile)}
        </div>

        {recent.length > 0 && (
          <div className="history">
            <h3>Last 5 sessions</h3>
            <div className="list">
              {recent.map((r, idx) => {
                const dayLabel = r.dayType || "All";
                return (
                  <Link
                    key={idx}
                    href={`/session?day=${encodeURIComponent(dayLabel)}&date=${r.date}`}
                    className="rowlink"
                  >
                    <div className="rowTop">
                      <span className="date">{r.date}</span>
                      <span
                        className="pill"
                        style={{background: DAY_COLORS[dayLabel] || "#334", color:"#041014"}}
                      >
                        {dayLabel}
                      </span>
                    </div>
                    <div className="rowExercises">{formatExercises(r.exercises || [])}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        :root { --bg:#0b1020; --card:#101726; --muted:#9aa3b2; --text:#f3f7ff;
                --accent:#27c281; --field:#0a1222; --border:#1a2234; }
        *{box-sizing:border-box}
        html,body{margin:0;padding:0;background:var(--bg);color:var(--text)}
        .wrap{width:100vw;max-width:428px;margin:0 auto;padding:12px}
        .card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px}
        h1{font-size:20px;margin:0 0 10px}
        h2{font-size:16px;margin:0 0 8px}
        h3{font-size:14px;margin:12px 0 8px;color:var(--muted)}
        label{font-size:12px;color:var(--muted);display:block;margin:8px 0 6px}
        input{width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--border);
          background:var(--field);color:var(--text);font-size:16px}
        input[type="number"]{color:var(--text);-webkit-text-fill-color:var(--text)}
        input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(39,194,129,.25)}
        .mt{margin-top:14px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .tile{display:flex;align-items:center;justify-content:center;height:56px;
          border-radius:12px;border:1px solid var(--border);background:#142036;color:var(--text);
          text-decoration:none;font-weight:600}
        .tile:active{transform:scale(.98)}
        .history{margin-top:14px}
        .list{display:grid;gap:8px}
        .rowlink{display:grid;gap:6px;text-decoration:none;color:var(--text);border:1px solid var(--border);
          border-radius:12px;padding:10px 12px;background:#0b1324}
        .rowlink:hover{border-color:var(--accent)}
        .rowTop{display:flex;align-items:center;gap:8px;justify-content:space-between}
        .date{font-variant-numeric:tabular-nums;color:var(--muted)}
        .pill{padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600}
        .rowExercises{color:rgba(243,247,255,.68);font-size:13px;line-height:1.4}
      `}</style>
    </div>
  );
}
