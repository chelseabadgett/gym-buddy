"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { getExercises, getSuggestions, saveSet } from "../lib/api";
import { listCustomExercises } from "../lib/customExercises";

const DIFFICULTY_CHOICES = [
  { key: "easy", label: "Easy", color: "#27c281" },
  { key: "okay", label: "Okay", color: "#ffba49" },
  { key: "hard", label: "Hard", color: "#ff6b6b" }
];

function buzz(ms = 20) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try { navigator.vibrate(ms); } catch {}
  }
}

export default function Session() {
  const router = useRouter();
  const { query } = router;
  const dayType = decodeURIComponent((query.day || "Arms").toString());
  const date = (query.date || new Date().toISOString().slice(0,10)).toString();

  const [remoteExercises, setRemoteExercises] = useState([]);
  const [customExercises, setCustomExercises] = useState([]);
  const [i, setI] = useState(0);
  const [exercise, setExercise] = useState("");
  const [sug, setSug] = useState(null);
  const [toast, setToast] = useState("");

  const [chelsea, setChelsea] = useState({ weight:"", reps:"", diff:"", note:"" });
  const [ashly,   setAshly]   = useState({ weight:"", reps:"", diff:"", note:"" });
  const [log, setLog] = useState([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setCustomExercises(listCustomExercises(dayType));
  }, [dayType]);

  useEffect(() => {
    (async () => {
      const list = await getExercises(dayType);
      setRemoteExercises(list || []);
      setI(0);
    })();
  }, [dayType]);

  const manualExercise = useMemo(() => {
    if (!router.isReady) return "";
    const raw = router.query.exercise;
    if (typeof raw === "string") return raw;
    if (Array.isArray(raw)) return raw[0] || "";
    return "";
  }, [router.isReady, router.query.exercise]);

  const exList = useMemo(() => {
    const merged = [];
    const seen = new Set();
    const push = (name) => {
      if (typeof name !== "string") return;
      const trimmed = name.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(trimmed);
    };
    if (manualExercise) push(manualExercise);
    customExercises.forEach(push);
    remoteExercises.forEach(push);
    return merged;
  }, [manualExercise, customExercises, remoteExercises]);

  useEffect(() => {
    setExercise(exList[i] || "");
  }, [exList, i]);

  useEffect(() => {
    if (manualExercise) setI(0);
  }, [manualExercise]);

  useEffect(() => {
    setSug(null);
    if (!exercise) return;
    (async () => {
      const s = await getSuggestions(exercise);
      setSug(s || null);
      setChelsea({ weight: s?.chelsea?.weight ?? "", reps: s?.chelsea?.reps ?? "", diff:"", note:"" });
      setAshly({   weight: s?.ashly?.weight   ?? "", reps: s?.ashly?.reps   ?? "", diff:"", note:"" });
    })();
  }, [exercise]);

  const done   = useMemo(() => log.filter(x => x.date===date && x.exercise===exercise).length, [log, date, exercise]);
  const target = useMemo(() => sug?.chelsea?.sets || sug?.ashly?.sets || 3, [sug]);
  const nextSet = done + 1;

  const hint = useMemo(() => {
    const lastC = sug?.last?.chelsea, lastA = sug?.last?.ashly;
    const sugC = sug?.chelsea, sugA = sug?.ashly;
    const mk = (p)=> p ? `${p.weight ?? "—"}×${p.reps ?? "—"}` : "—";
    if (lastC?.weight || lastA?.weight) return `Last: C ${mk(lastC)} • A ${mk(lastA)}`;
    if (sugC?.weight  || sugA?.weight)  return `Preset: C ${mk(sugC)} • A ${mk(sugA)}`;
    return "";
  }, [sug]);

  const flash = (t)=>{ setToast(t); setTimeout(()=>setToast(""),1100); };

  async function save() {
    if (!exercise) return flash("Pick exercise");
    if (!chelsea.weight && !ashly.weight) return flash("Enter weight");

    const payload = {
      date,
      exercise,
      setNumber: nextSet,
      sets: target,
      chelsea:{
        weight: chelsea.weight?Number(chelsea.weight):"",
        reps:chelsea.reps?Number(chelsea.reps):"",
        diff:chelsea.diff?.trim()||"",
        note:chelsea.note?.trim()||""
      },
      ashly:{
        weight: ashly.weight?Number(ashly.weight):"",
        reps:ashly.reps?Number(ashly.reps):"",
        diff:ashly.diff?.trim()||"",
        note:ashly.note?.trim()||""
      },
      notes: notes.trim()
    };
    const res = await saveSet(payload);
    if (!res?.ok) return flash("Save failed");

    setLog(l=>[...l,{date,exercise,set:nextSet}]);
    const fresh = await getSuggestions(exercise);
    setSug(fresh || null);
    setChelsea(c => ({
      ...c,
      weight: fresh?.chelsea?.weight ?? c.weight,
      reps: fresh?.chelsea?.reps ?? c.reps,
      diff: "",
      note: ""
    }));
    setAshly(a => ({
      ...a,
      weight: fresh?.ashly?.weight ?? a.weight,
      reps: fresh?.ashly?.reps ?? a.reps,
      diff: "",
      note: ""
    }));
    setNotes("");

    const nextTarget = fresh?.chelsea?.sets ?? fresh?.ashly?.sets ?? target;
    const doneNow = nextSet >= nextTarget;
    buzz(20);                     // << haptic tap
    flash(doneNow ? `✅ ${exercise} Complete` : "✅ Set logged");
    if (doneNow) {
      setTimeout(() => setI(idx => Math.min(idx + 1, exList.length - 1)), 600);
    }
  }

  const completedExercises = useMemo(() => {
    const counts = new Map();
    for (const row of log) if (row.date===date) counts.set(row.exercise,(counts.get(row.exercise)||0)+1);
    return exList.filter(ex => (counts.get(ex)||0) >= (ex===exercise?target:3));
  }, [log, date, exList, exercise, target]);

  const dots = (d,t)=> "●".repeat(Math.min(d,t)) + "○".repeat(Math.max(0,t - Math.min(d,t)));

  return (
    <div className="wrap">
      <div className="card">
        <div className="toprow">
          <button className="link" onClick={()=>router.replace("/")}>‹ Day</button>
          <div className="date">{date}</div>
        </div>

        <h1>{dayType}</h1>
        <div className="pillbar">
          <Link
            href={{
              pathname: "/new-exercise",
              query: {
                day: dayType,
                date,
                returnTo: router.asPath
              }
            }}
            className="pillButton add"
          >
            + Add exercise
          </Link>
          {exList.map((ex) => (
            <button
              key={ex}
              type="button"
              className={`pillButton ${exList[i] === ex ? "active" : ""}`}
              onClick={() => {
                const nextIndex = exList.indexOf(ex);
                if (nextIndex !== -1) setI(nextIndex);
              }}
            >
              {ex}
            </button>
          ))}
        </div>
        <div className="exRow">
          <button disabled={i<=0} onClick={()=>setI(i-1)} className="nav">‹</button>
          <div className="exName">{exercise || "No exercises found"}</div>
          <button disabled={i>=exList.length-1} onClick={()=>setI(i+1)} className="nav">›</button>
        </div>

        {exercise && (
          <>
            <div className="progress">
              <span className="pill">Set {done + 1} / {target}</span>
              <span className="dots">{dots(done, target)}</span>
            </div>
            {hint && <div className="hint">{hint}</div>}
          </>
        )}

        <div className="panel">
          <div className="col">
            <div className="label">Chelsea</div>
            <div className="metrics">
              <div className="metric">
                <div className="metricLabel">Weight</div>
                <input
                  className="chipInput"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={chelsea.weight}
                  onChange={(e)=>setChelsea(c=>({...c,weight:e.target.value}))}
                />
              </div>
              <div className="metric">
                <div className="metricLabel">Reps</div>
                <input
                  className="chipInput"
                  type="number"
                  inputMode="numeric"
                  value={chelsea.reps}
                  onChange={(e)=>setChelsea(c=>({...c,reps:e.target.value}))}
                />
              </div>
            </div>
            <div className="difficultyRow">
              <div className="metricLabel">Difficulty</div>
              <div className="diffGroup">
                {DIFFICULTY_CHOICES.map(({ key, label, color }) => (
                  <button
                    key={key}
                    type="button"
                    className={`diffButton ${chelsea.diff === key ? "active" : ""}`}
                    onClick={()=>setChelsea(c=>({...c,diff:c.diff===key?"":key}))}
                    style={{ "--shade": color }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="noteRow">
              <div className="metricLabel">Note</div>
              <input
                type="text"
                className="noteInput"
                placeholder="e.g. 8 down, +10 mid-set"
                value={chelsea.note}
                onChange={(e)=>setChelsea(c=>({...c,note:e.target.value}))}
              />
            </div>
          </div>
          <div className="col">
            <div className="label">Ashly</div>
            <div className="metrics">
              <div className="metric">
                <div className="metricLabel">Weight</div>
                <input
                  className="chipInput"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={ashly.weight}
                  onChange={(e)=>setAshly(a=>({...a,weight:e.target.value}))}
                />
              </div>
              <div className="metric">
                <div className="metricLabel">Reps</div>
                <input
                  className="chipInput"
                  type="number"
                  inputMode="numeric"
                  value={ashly.reps}
                  onChange={(e)=>setAshly(a=>({...a,reps:e.target.value}))}
                />
              </div>
            </div>
            <div className="difficultyRow">
              <div className="metricLabel">Difficulty</div>
              <div className="diffGroup">
                {DIFFICULTY_CHOICES.map(({ key, label, color }) => (
                  <button
                    key={key}
                    type="button"
                    className={`diffButton ${ashly.diff === key ? "active" : ""}`}
                    onClick={()=>setAshly(a=>({...a,diff:a.diff===key?"":key}))}
                    style={{ "--shade": color }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="noteRow">
              <div className="metricLabel">Note</div>
              <input
                type="text"
                className="noteInput"
                placeholder="e.g. 5 down, slow ecc."
                value={ashly.note}
                onChange={(e)=>setAshly(a=>({...a,note:e.target.value}))}
              />
            </div>
          </div>
        </div>

        <div className="notesBlock">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            className="notesInput"
            placeholder="Dropsets, tempo changes, pins, how it felt…"
            value={notes}
            onChange={(e)=>setNotes(e.target.value)}
          />
        </div>

        <div className="actions">
          <button className="cta" onClick={save}>✅ Log set</button>
        </div>

        {completedExercises.length>0 && (
          <div className="done">
            <h3>Completed today</h3>
            <div className="list">
              {completedExercises.map(ex=>(
                <div key={ex} className="item">
                  <span className="name">{ex}</span>
                  <span className="tag">Complete</span>
                  <span className="check">✓</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>

      <style jsx global>{`
        :root{--bg:#0b1020;--card:#101726;--muted:#9aa3b2;--text:#f3f7ff;--accent:#27c281;--field:#0a1222;--border:#1a2234}
        *{box-sizing:border-box} html,body{margin:0;padding:0;background:var(--bg);color:var(--text)}
        .wrap{width:100vw;max-width:428px;margin:0 auto;padding:12px}
        .card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px}
        h1{font-size:18px;margin:8px 0 10px}
        .toprow{display:flex;justify-content:space-between;align-items:center}
        .link{background:transparent;border:0;color:var(--muted);font-size:16px}
        .date{font-size:12px;color:var(--muted)}
        .exRow{display:flex;align-items:center;gap:8px;margin:6px 0 4px}
        .nav{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:#142036;color:var(--text)}
        .nav:disabled{opacity:.3}
        .exName{flex:1;text-align:center;font-weight:600}
        .progress{display:flex;align-items:center;gap:8px;margin:8px 0 2px;color:var(--muted);font-size:12px}
        .pill{background:#0f1a2c;border:1px solid var(--border);padding:2px 8px;border-radius:999px}
        .pillbar{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;margin-bottom:6px}
        .pillbar::-webkit-scrollbar{display:none}
        .pillButton{background:#0f1a2c;border:1px solid var(--border);padding:6px 12px;border-radius:999px;color:var(--muted);font-size:12px;cursor:pointer;transition:all .15s;text-decoration:none;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
        .pillButton.add{border-style:dashed;color:var(--accent)}
        .pillButton.active{background:var(--accent);border-color:var(--accent);color:#03150e;font-weight:600}
        .pillButton:active{transform:scale(.97)}
        .dots{margin-left:auto;letter-spacing:2px}
        .hint{font-size:12px;color:var(--muted);margin-bottom:8px}
        .panel{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
        @media (max-width:390px){.panel{grid-template-columns:1fr}}
        .col{background:#0c1426;border:1px solid var(--border);border-radius:14px;padding:12px}
        .label{font-weight:600;margin-bottom:8px}
        .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
        .metric{display:flex;flex-direction:column;gap:6px}
        .metricLabel{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;font-weight:600}
        .chipInput{width:100%;background:#152034;border:1px solid var(--border);border-radius:12px;padding:12px;font-size:20px;font-weight:600;color:var(--text);text-align:center;-webkit-text-fill-color:var(--text);outline:none;transition:border-color .2s,box-shadow .2s;appearance:textfield}
        .chipInput::-webkit-outer-spin-button,
        .chipInput::-webkit-inner-spin-button{display:none}
        .chipInput::placeholder{color:rgba(243,247,255,.4)}
        .chipInput:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(39,194,129,.25)}
        .difficultyRow{margin-top:12px;display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--border);border-radius:12px;background:#0b1527}
        .diffGroup{display:flex;gap:8px;flex-wrap:wrap}
        .diffButton{flex:1;min-width:72px;background:rgba(255,255,255,.02);border:1px solid var(--shade, var(--border));border-radius:999px;padding:8px 0;font-size:13px;font-weight:600;text-transform:capitalize;color:var(--shade,#cbd2e3);cursor:pointer;transition:transform .12s,box-shadow .2s,background .2s,color .2s}
        .diffButton.active{background:var(--shade,#27c281);color:#041014;box-shadow:0 8px 18px rgba(0,0,0,.35)}
        .diffButton:active{transform:scale(.97)}
        .noteRow{margin-top:10px;display:flex;flex-direction:column;gap:6px}
        .noteInput{width:100%;background:#0f1a2c;border:1px solid var(--border);border-radius:999px;padding:10px 16px;font-size:14px;color:var(--text);outline:none}
        .noteInput::placeholder{color:rgba(243,247,255,.55)}
        .noteInput:focus{border-color:var(--accent);box-shadow:0 0 0 2px rgba(39,194,129,.2)}
        .notesBlock{margin-top:12px;display:flex;flex-direction:column;gap:6px}
        .notesBlock label{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
        .notesInput{width:100%;min-height:72px;background:#0c1426;border:1px solid var(--border);border-radius:12px;padding:12px;color:var(--text);font-size:14px;resize:vertical;outline:none}
        .notesInput::placeholder{color:rgba(243,247,255,.5)}
        .notesInput:focus{border-color:var(--accent);box-shadow:0 0 0 2px rgba(39,194,129,.2)}
        .actions{display:grid;grid-template-columns:1fr;gap:10px;margin-top:14px}
        .cta{background:var(--accent);border:0;border-radius:12px;padding:14px 16px;color:#03150e;font-weight:700}
        .done{margin-top:14px}
        .done h3{font-size:16px;margin:0 0 8px}
        .list{display:grid;gap:8px}
        .item{display:flex;align-items:center;gap:8px;background:#0b1324;border:1px solid var(--border);border-radius:12px;padding:8px}
        .name{font-weight:600}
        .tag{margin-left:auto;font-size:12px;background:#0f1a2c;border:1px solid var(--border);padding:2px 8px;border-radius:999px}
        .check{width:18px;text-align:center;color:var(--accent);font-weight:700}
        .toast{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;background:#0f1a2c;border:1px solid var(--border);padding:10px 14px;border-radius:10px;color:var(--text);font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.35);z-index:50;max-width:420px;width:calc(100vw - 24px)}
      `}</style>
    </div>
  );
}
