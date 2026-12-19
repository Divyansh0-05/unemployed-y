"use client";
import { useEffect, useState } from "react";

const day = () => new Date().toISOString().slice(0, 10);
const ago = (t) => {
  const d = Math.floor((Date.now() - t) / 86400000);
  return !t ? "" : d < 1 ? "today" : d === 1 ? "yesterday" : `${d}d ago`;
};

export default function Jobs({ roles, first }) {
  const [role, setRole] = useState(roles[0].id);
  const [cache, setCache] = useState({ [roles[0].id]: first });
  const [streak, setStreak] = useState({ n: 0, today: false });

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("uoe-streak") || "{}");
      const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      setStreak({ n: s.last === day() || s.last === y ? s.n || 0 : 0, today: s.last === day() });
    } catch {}
  }, []);

  useEffect(() => {
    if (cache[role]) return;
    let live = true;
    fetch(`/api/jobs?role=${role}`).then((r) => r.json()).then((d) => live && setCache((c) => ({ ...c, [role]: d.jobs })))
      .catch(() => live && setCache((c) => ({ ...c, [role]: [] })));
    return () => { live = false; };
  }, [role, cache]);

  function applied() {
    if (streak.today) return;
    const n = streak.n + 1;
    try { localStorage.setItem("uoe-streak", JSON.stringify({ last: day(), n })); } catch {}
    setStreak({ n, today: true });
  }

  const jobs = cache[role];
  return (
    <aside className="panel glass jobs">
      <header className="jobs-head">
        <h2>Apply every day</h2>
        <button className={`btn ghost${streak.today ? " done" : ""}`} onClick={applied} aria-pressed={streak.today}>
          {streak.today ? `Applied today · ${streak.n} day${streak.n === 1 ? "" : "s"}` : streak.n ? `I applied today (${streak.n} day streak)` : "I applied today"}
        </button>
      </header>
      <div className="chips" role="tablist" aria-label="Role">
        {roles.map((r) => (
          <button key={r.id} role="tab" aria-selected={role === r.id} className={role === r.id ? "on" : ""} onClick={() => setRole(r.id)}>{r.label}</button>
        ))}
      </div>
      <ol className="feed">
        {!jobs && <li className="empty">Finding fresh jobs...</li>}
        {jobs?.map((j) => (
          <li key={j.id}>
            <a href={j.url} target="_blank" rel="noopener noreferrer">{j.title}</a>
            <small>{[j.company, j.where, ago(j.time)].filter(Boolean).join(" · ")}<span className="src">{j.source}</span></small>
          </li>
        ))}
        {jobs?.length === 0 && <li className="empty">No fresher roles right now. Try another role.</li>}
      </ol>
      <small>10 new jobs a day, freshers first, from several job boards.</small>
    </aside>
  );
}