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

  const chars = count.toLocaleString("en-US").split("");
  return (
    <div className="counter glass" role="status" aria-label={`${count} berozgaar visits`}>
      <span className="live" />
      <strong aria-hidden="true">
        {chars.map((c, i) => (c === "," ? <span key={chars.length - i}>,</span> : <Digit key={chars.length - i} d={+c} />))}
      </strong>
      <span aria-hidden="true">berozgaar {count === 1 ? "visit" : "visits"}</span>
      {plus.n > 0 && <em key={plus.key} className="plus" aria-hidden="true">+{plus.n}</em>}
    </div>
  );
}
