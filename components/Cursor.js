"use client";
import { useEffect, useRef } from "react";

// a soft light, lit panel edges, magnetic buttons, and a cat that chases the pointer
export default function Cursor() {
  const light = useRef(null);
  const cat = useRef(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let px = -300, py = -300, lx = px, ly = py, cx = -80, cy = -80, face = 1, idle = 0, seen = false;
    let frame, then = performance.now(), magnet = null;

    const move = (e) => {
      px = e.clientX; py = e.clientY;
      if (!seen) { seen = true; cx = -60; cy = py + 26; } // the cat walks in from the left edge
      document.documentElement.classList.add("pointing");
      const t = e.target instanceof Element ? e.target : null;
      const g = t?.closest(".glass") ?? null;
      if (g) {
        const r = g.getBoundingClientRect();
        g.style.setProperty("--px", `${px - r.left}px`);
        g.style.setProperty("--py", `${py - r.top}px`);
      }
      const b = t?.closest(".btn, .toggle") ?? null;
      if (magnet && magnet !== b) magnet.style.translate = "";
      magnet = b;
      if (b) {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(px - r.left - r.width / 2) * 0.08}px ${(py - r.top - r.height / 2) * 0.16}px`;
      }
    };
    const leave = () => document.documentElement.classList.remove("pointing");

    const draw = (now) => {
      const dt = Math.min((now - then) / 1000, 0.05);
      then = now;
      lx += (px - lx) * 0.07; ly += (py - ly) * 0.07;
      light.current.style.transform = `translate(${lx}px, ${ly}px)`;

      const tx = px, ty = py + 26, dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy);
      let state = "sit";
      if (d > 80) {
        const sp = Math.min(460, 150 + (d - 80) * 2.4);
        cx += (dx / d) * sp * dt; cy += (dy / d) * sp * dt;
        if (Math.abs(dx) > 6) face = dx > 0 ? 1 : -1;
        state = "run"; idle = 0;
      } else if ((idle += dt) > 6) state = "nap";
      cat.current.dataset.state = state;
      cat.current.style.transform = `translate(${cx - 32}px, ${cy - 40}px) scaleX(${face})`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <span ref={light} className="light" aria-hidden="true" />
      <span ref={cat} className="cat" aria-hidden="true" data-state="sit">
        <svg viewBox="0 0 64 40" width="64" height="40">
          <path className="tail" d="M13 26 C3 24 2 12 9 7" />
          <g className="leg b"><rect x="16" y="29" width="5" height="10" rx="2.5" /></g>
          <g className="leg a"><rect x="23" y="29" width="5" height="10" rx="2.5" /></g>
          <ellipse cx="30" cy="24" rx="19" ry="9.5" />
          <g className="leg a"><rect x="37" y="29" width="5" height="10" rx="2.5" /></g>
          <g className="leg b"><rect x="44" y="29" width="5" height="10" rx="2.5" /></g>
          <circle cx="51" cy="17" r="8.5" />
          <path d="M44 12 L45.5 2.5 L52 9Z" />
          <path d="M52 9 L58.5 2.5 L58.5 13Z" />
          <circle className="eye" cx="54.5" cy="16" r="1.6" />
        </svg>
      </span>
    </>
  );
}