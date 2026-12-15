"use client";
import { useEffect, useRef } from "react";

const rand = (a, b) => a + Math.random() * (b - a);

// a soft dot drawn once and reused: cheaper and smoother than shadowBlur
function sprite(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.25, `rgba(${rgb},.75)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return c;
}

// Pollen by day, fireflies by night. The pointer stirs them like moving air.
export default function Scene() {
  const canvas = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = canvas.current, x = c.getContext("2d");
    const pollen = sprite("255,250,225"), glow = sprite("228,255,150");
    let w, h, frame, then = performance.now(), shoot = null;
    let mx = -999, my = -999, vx = 0, vy = 0;

    const size = () => {
      const r = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      c.width = w * r; c.height = h * r;
      x.setTransform(r, 0, 0, r, 0, 0);
    };
    size();
    const motes = Array.from({ length: innerWidth < 700 ? 60 : 140 }, () => ({
      x: rand(0, w), y: rand(0, h), vx: 0, vy: 0, z: Math.random() ** 2, p: rand(0, 6.3),
    }));
    const stars = Array.from({ length: 130 }, () => ({ x: Math.random(), y: rand(0, 0.55), s: rand(0.3, 1.2), p: rand(0, 6.3) }));

    const draw = (now) => {
      const dt = Math.max(0, Math.min((now - then) / 1000, 0.05)), t = now / 1000, k = dt * 60;
      then = now;
      const night = document.documentElement.dataset.theme === "dark";
      x.clearRect(0, 0, w, h);

      if (night) {
        x.fillStyle = "#fff";
        for (const s of stars) {
          x.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.6 + s.p));
          x.beginPath(); x.arc(s.x * w, s.y * h, s.s, 0, 7); x.fill();
        }
        if (!shoot && Math.random() < 0.0015) shoot = { x: rand(0.3, 0.9) * w, y: rand(0.05, 0.25) * h, life: 1 };
        if (shoot) {
          const g = x.createLinearGradient(shoot.x, shoot.y, shoot.x + 140, shoot.y - 55);
          g.addColorStop(0, `rgba(255,255,255,${shoot.life})`); g.addColorStop(1, "rgba(255,255,255,0)");
          x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.5;
          x.beginPath(); x.moveTo(shoot.x, shoot.y); x.lineTo(shoot.x + 140, shoot.y - 55); x.stroke();
          shoot.x -= 9 * k; shoot.y += 3.5 * k; shoot.life -= 0.016 * k;
          if (shoot.life <= 0) shoot = null;
        }
      }

      for (const m of motes) {
        const dx = m.x - mx, dy = m.y - my, d = Math.hypot(dx, dy);
        if (d < 180) {
          const f = (1 - d / 180) * (0.4 + m.z);
          m.vx += (vx * 0.06 - (dy / (d || 1)) * 0.25) * f; // carried along, with a little swirl
          m.vy += (vy * 0.06 + (dx / (d || 1)) * 0.25) * f;
        }
        const drag = 0.95 ** k;
        m.vx *= drag; m.vy *= drag;
        m.x += (m.vx + 0.15 + m.z * 0.35 + Math.sin(t * 0.7 + m.p) * 0.18) * k;
        m.y += (m.vy + Math.cos(t * 0.5 + m.p) * 0.22 - (night ? 0.08 : -0.06)) * k;
        m.x = (m.x + w + 40) % (w + 40); m.y = (m.y + h + 40) % (h + 40);
        const r = 2 + m.z * 7;
        x.globalAlpha = night
          ? (m.y > h * 0.45 ? 0.2 + 0.8 * Math.max(0, Math.sin(t * 1.4 + m.p * 3)) : 0)
          : 0.35 + (1 - m.z) * 0.45;
        x.drawImage(night ? glow : pollen, m.x - r, m.y - r, r * 2, r * 2);
      }
      x.globalAlpha = 1;
      vx *= 0.85; vy *= 0.85;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const move = (e) => {
      if (mx > -999) { vx = Math.max(-40, Math.min(40, e.clientX - mx)); vy = Math.max(-40, Math.min(40, e.clientY - my)); }
      mx = e.clientX; my = e.clientY;
    };
    const gust = (e) => {
      for (const m of motes) {
        const dx = m.x - e.clientX, dy = m.y - e.clientY, d = Math.hypot(dx, dy) || 1;
        if (d < 260) { m.vx += (dx / d) * (1 - d / 260) * 9; m.vy += (dy / d) * (1 - d / 260) * 9; }
      }
    };
    addEventListener("resize", size);
    addEventListener("pointermove", move);
    addEventListener("pointerdown", gust);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", size); removeEventListener("pointermove", move); removeEventListener("pointerdown", gust);
    };
  }, []);

  return (
    <>
      <div className="backdrop" onContextMenu={(e) => e.preventDefault()} aria-hidden="true">
        <div className="scene">
          <div className="art">
            <div className="pic" />
            <div className="tint" />
            <div className="rays" />
            <div className="moonlight" />
            <span className="moon" />
            <span className="glow" />
            <span className="screen" />
          </div>
          <div className="vignette" />
        </div>
      </div>
      <canvas ref={canvas} className="air" aria-hidden="true" />
    </>
  );
}
