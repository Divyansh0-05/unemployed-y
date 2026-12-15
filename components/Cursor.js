"use client";
import { useEffect, useRef } from "react";

// a thin ring and soft light that trail the pointer, plus lit panel edges
export default function Cursor() {
  const ring = useRef(null);
  const light = useRef(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let px = -200, py = -200, rx = px, ry = py, lx = px, ly = py, scale = 1, goal = 1, frame, glass = null, magnet = null;

    const move = (e) => {
      px = e.clientX; py = e.clientY;
      document.documentElement.classList.add("pointing");
      const t = e.target instanceof Element ? e.target : null;
      goal = t?.closest("button, a") ? 1.8 : t?.closest("input, textarea") ? 0 : 1;
      const g = t?.closest(".glass") ?? null;
      glass = g;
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
    const draw = () => {
      rx += (px - rx) * 0.2; ry += (py - ry) * 0.2;
      lx += (px - lx) * 0.07; ly += (py - ly) * 0.07;
      scale += (goal - scale) * 0.18;
      ring.current.style.transform = `translate(${rx}px, ${ry}px) scale(${scale})`;
      light.current.style.transform = `translate(${lx}px, ${ly}px)`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      glass = magnet = null;
    };
  }, []);

  return (
    <>
      <span ref={light} className="light" aria-hidden="true" />
      <span ref={ring} className="ring" aria-hidden="true" />
    </>
  );
}
