"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { addCustomExercise } from "../lib/customExercises";

const DAY_OPTIONS = ["", "Arms", "Legs", "Back/Core", "All"];

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function NewExercise() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [dayType, setDayType] = useState("");
  const [date, setDate] = useState(todayIso());
  const [returnTo, setReturnTo] = useState("");

  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    const { day, date: queryDate, returnTo: rt } = router.query;
    if (typeof day === "string" && day !== "undefined") {
      setDayType(decodeURIComponent(day));
    }
    if (typeof queryDate === "string" && queryDate !== "undefined") {
      setDate(queryDate);
    }
    if (typeof rt === "string") {
      setReturnTo(rt);
    }
  }, [router.isReady, router.query]);

  const targetSessionHref = useMemo(() => {
    const baseDay = dayType || undefined;
    const params = new URLSearchParams();
    if (baseDay) params.set("day", baseDay);
    if (date) params.set("date", date);
    if (name.trim()) params.set("exercise", name.trim());
    return `/session${params.toString() ? `?${params.toString()}` : ""}`;
  }, [dayType, date, name]);

  async function submit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter an exercise name.");
      return;
    }
    setError("");
    const result = addCustomExercise({ name: trimmed, category: dayType });
    if (!result.ok) {
      setError("Unable to save this exercise in your browser.");
      return;
    }
    setDone(true);
    const destination =
      returnTo && returnTo.startsWith("/")
        ? returnTo
        : targetSessionHref;
    setTimeout(() => {
      router.replace(destination);
    }, 600);
  }

  return (
    <div className="wrap">
      <div className="card">
        <div className="top">
          <Link href={returnTo && returnTo.startsWith("/") ? returnTo : "/"} className="back">
            ‹ Back
          </Link>
          <h1>Add exercise</h1>
        </div>

        <form onSubmit={submit} className="form">
          <label htmlFor="exercise">Exercise name</label>
          <input
            id="exercise"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Squats"
          />

          <label htmlFor="dayType">Day type (optional)</label>
          <select
            id="dayType"
            value={dayType}
            onChange={(e) => setDayType(e.target.value)}
          >
            {DAY_OPTIONS.map((opt) => (
              <option key={opt || "none"} value={opt}>
                {opt || "Unassigned"}
              </option>
            ))}
          </select>

          <label htmlFor="date">Log for date</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          {error && <div className="error">{error}</div>}
          {done && <div className="success">Exercise added!</div>}

          <button type="submit" className="cta">
            Save exercise
          </button>
        </form>
      </div>

      <style jsx global>{`
        :root{--bg:#0b1020;--card:#101726;--muted:#9aa3b2;--text:#f3f7ff;--accent:#27c281;--field:#0a1222;--border:#1a2234}
        html,body{margin:0;padding:0;background:var(--bg);color:var(--text)}
        *{box-sizing:border-box}
        .wrap{width:100vw;max-width:428px;margin:0 auto;padding:12px}
        .card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px}
        .top{display:flex;align-items:center;gap:12px;margin-bottom:10px}
        .back{color:var(--muted);text-decoration:none;font-size:14px}
        h1{font-size:20px;margin:0}
        .form{display:grid;gap:12px}
        label{font-size:12px;color:var(--muted)}
        input,select{width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--border);background:var(--field);color:var(--text);font-size:16px}
        select{appearance:none;background-image:url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3e%3cpath fill='%23f3f7ff' d='M6 8 0 0h12z'/%3e%3c/svg%3e");background-repeat:no-repeat;background-position:right 12px center;background-size:12px 8px}
        input:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(39,194,129,.25);outline:none}
        .cta{background:var(--accent);border:0;border-radius:12px;padding:14px 16px;color:#03150e;font-weight:700;cursor:pointer}
        .cta:disabled{opacity:.7;cursor:default}
        .error{color:#ff6b6b;font-size:13px}
        .success{color:var(--accent);font-size:13px}
      `}</style>
    </div>
  );
}
