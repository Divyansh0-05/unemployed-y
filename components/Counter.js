"use client";
import { useEffect, useRef, useState } from "react";

function Digit({ d }) {
  return (
    <span className="digit">
      <span style={{ transform: `translateY(${-d * 10}%)` }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <i key={n}>{n}</i>)}
      </span>
    </span>
  );
}

let visit; // one visit per page load, even when React runs effects twice in dev

export default function Counter({ initial }) {
  const [count, setCount] = useState(initial);
  const [plus, setPlus] = useState({ n: 0, key: 0 });
  const seen = useRef(initial);

  useEffect(() => {
    const n = count - seen.current;
    seen.current = count;
    if (n > 0) setPlus((p) => ({ n, key: p.key + 1 }));
  }, [count]);

  useEffect(() => {
    const load = (method) =>
      fetch("/api/visit", { method }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const show = (d) => d && setCount(d.count);
    (visit ??= load("POST")).then(show);
    const timer = setInterval(() => document.hidden || load("GET").then(show), 8000);
    return () => clearInterval(timer);
  }, []);

  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const kind = useRef("mouse"); // last pointer type: touch taps toggle, a mouse hovers
  const touched = useRef(false);
  const box = useRef(null);

  useEffect(() => {
    if (open) fetch("/api/countries").then((r) => r.json()).then((d) => setRows(d.rows)).catch(() => setRows([]));
  }, [open, count]);

  // Teach the gesture once: the list peeks open for a moment on someone's first visit.
  useEffect(() => {
    try { if (localStorage.getItem("uoe-peek")) return; } catch { return; }
    let t2;
    const t1 = setTimeout(() => {
      if (touched.current) return;
      try { localStorage.setItem("uoe-peek", "1"); } catch {}
      setOpen(true);
      t2 = setTimeout(() => !touched.current && setOpen(false), 2600);
    }, 2800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // Tapping anywhere else closes it on touch screens.
  useEffect(() => {
    if (!open) return;
    const away = (e) => box.current?.contains(e.target) || setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const names = typeof Intl !== "undefined" && Intl.DisplayNames ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
  const label = (c) => { if (c === "??") return "Earlier visits"; try { return names?.of(c) || c; } catch { return c; } };
  const top = rows?.[0]?.visits || 1;

  const chars = count.toLocaleString("en-US").split("");
  return (
    <div className="cwrap" ref={box}>
      <div className={`counter glass${open ? " open" : ""}`} role="button" tabIndex={0} aria-expanded={open}
        aria-label={`${count} berozgaar visits. ${open ? "Hide" : "Show"} countries`}
        onPointerDown={(e) => { kind.current = e.pointerType; touched.current = true; }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") { touched.current = true; setOpen(true); } }}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onClick={() => kind.current !== "mouse" && setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen((o) => !o); } if (e.key === "Escape") setOpen(false); }}>
        <div className="chead">
          <span className="live" />
          <strong aria-hidden="true">
            {chars.map((c, i) => (c === "," ? <span key={chars.length - i}>,</span> : <Digit key={chars.length - i} d={+c} />))}
          </strong>
          <span aria-hidden="true">berozgaar {count === 1 ? "visit" : "visits"}</span>
          <svg className="globe" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
            <defs>
              <radialGradient id="globe-shade" cx="35%" cy="30%" r="80%">
                <stop offset="0" stopColor="currentColor" stopOpacity=".32" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
              </radialGradient>
            </defs>
            <circle cx="12" cy="12" r="10" fill="url(#globe-shade)" />
            <ellipse className="mer m1" cx="12" cy="12" rx="10" ry="10" />
            <ellipse className="mer m2" cx="12" cy="12" rx="10" ry="10" />
            <ellipse className="mer m3" cx="12" cy="12" rx="10" ry="10" />
            <path d="M3 7.6Q12 10.4 21 7.6" />
            <path d="M2 12Q12 15 22 12" />
            <path d="M3 16.4Q12 19.2 21 16.4" />
            <circle className="ping" cx="16.2" cy="8.6" r="2.6" stroke="none" />
            <circle className="dot" cx="16.2" cy="8.6" r="1.5" stroke="none" />
          </svg>
        </div>
        <div className="countries" aria-hidden={!open}>
          <ul>
            {!rows && <li className="muted">Counting countries...</li>}
            {rows?.length === 0 && <li className="muted">No countries yet.</li>}
            {rows?.map((r, n) => (
              <li key={r.country} style={{ "--n": n }}>
                <span className="cn">{label(r.country)}</span>
                <span className="bar"><i style={{ width: `${Math.max(5, (r.visits / top) * 100)}%` }} /></span>
                <span className="cv">{r.visits.toLocaleString("en-US")}</span>
              </li>
            ))}
          </ul>
        </div>
        {plus.n > 0 && <em key={plus.key} className="plus" aria-hidden="true">+{plus.n}</em>}
      </div>
    </div>
  );
}