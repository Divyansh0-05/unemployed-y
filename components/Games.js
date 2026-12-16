"use client";
import { useEffect, useRef, useState } from "react";
import Runner from "./Runner";

const W = 360, H = 480;
const rand = (a, b) => a + Math.random() * (b - a);
const GAMES = {
  catch: { name: "Catch the offer", how: "Drag or use arrow keys. Catch offers, dodge rejections.", unit: "offers" },
  pop: { name: "Pop the rejections", how: "Tap every rejection before the 30 seconds run out.", unit: "popped" },
  run: { name: "Ghost the recruiter", how: "", unit: "m" },
};

function mail(x, m) {
  x.save(); x.translate(m.x, m.y); x.rotate(Math.sin(m.y / 40) * 0.12);
  x.fillStyle = m.good ? "#35b34a" : "#ef5a5a";
  x.beginPath(); x.roundRect(-24, -17, 48, 34, 6); x.fill();
  x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); x.moveTo(-22, -13); x.lineTo(0, 3); x.lineTo(22, -13); x.stroke();
  x.fillStyle = "#fff"; x.font = "700 11px sans-serif"; x.textAlign = "center"; x.fillText(m.good ? "OFFER" : "NOPE", 0, 14);
  x.restore();
}

export default function Games() {
  const dialog = useRef(null);
  const canvas = useRef(null);
  const [game, setGame] = useState("catch");
  const [run, setRun] = useState(0); // 0 = not started
  const [hud, setHud] = useState({ score: 0, extra: "", over: false });
  const [best, setBest] = useState(0);

  useEffect(() => {
    try { setBest(+localStorage.getItem(`best-${game}`) || 0); } catch {}
    if (game === "run") return;
    const c = canvas.current, x = c.getContext("2d");
    x.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    x.clearRect(0, 0, W, H);
    if (!run) return;

    let frame, last = performance.now(), wait = 0, score = 0, lives = 3, time = 30, px = W / 2, dir = 0, shown = "";
    let items = [], bits = [];
    const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; };
    const burst = (bx, by, color) => { for (let i = 0; i < 14; i++) bits.push({ x: bx, y: by, vx: rand(-160, 160), vy: rand(-200, 90), life: 1, color }); };
    const move = (e) => { if (game === "catch") px = Math.max(30, Math.min(W - 30, at(e)[0])); };
    const tap = (e) => {
      move(e);
      if (game !== "pop") return;
      const [tx, ty] = at(e);
      const i = items.findIndex((m) => Math.hypot(m.x - tx, m.y - ty) < 34);
      if (i >= 0) { burst(items[i].x, items[i].y, "#ef5a5a"); items.splice(i, 1); score++; }
    };
    const key = (down) => (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      dir = down ? (e.key === "ArrowLeft" ? -1 : 1) : 0;
    };
    const press = key(true), lift = key(false);
    c.addEventListener("pointerdown", tap); c.addEventListener("pointermove", move);
    addEventListener("keydown", press); addEventListener("keyup", lift);

    const loop = (now) => {
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.1)); last = now;
      x.clearRect(0, 0, W, H);
      wait -= dt;
      if (game === "pop") time -= dt;
      if (wait <= 0) {
        if (game === "catch") {
          items.push({ x: rand(30, W - 30), y: -20, v: rand(120, 170) + score * 5, good: Math.random() < 0.6 });
          wait = Math.max(0.35, 0.85 - score * 0.015);
        } else {
          items.push({ x: rand(36, W - 36), y: H + 20, v: -rand(90, 170), good: false });
          wait = 0.45;
        }
      }
      px = Math.max(30, Math.min(W - 30, px + dir * 340 * dt));
      items = items.filter((m) => {
        m.y += m.v * dt;
        if (game === "catch" && m.y > H - 62 && m.y < H - 30 && Math.abs(m.x - px) < 46) {
          if (m.good) score++; else lives--;
          burst(m.x, m.y, m.good ? "#35b34a" : "#ef5a5a");
          return false;
        }
        mail(x, m);
        return m.y < H + 30 && m.y > -30;
      });
      bits = bits.filter((b) => {
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 500 * dt; b.life -= dt * 1.6;
        x.globalAlpha = Math.max(b.life, 0); x.fillStyle = b.color; x.fillRect(b.x, b.y, 6, 6); x.globalAlpha = 1;
        return b.life > 0;
      });
      if (game === "catch") {
        x.fillStyle = "#c9d3e6"; x.beginPath(); x.roundRect(px - 30, H - 58, 60, 36, 5); x.fill();
        x.fillStyle = "#2f7be8"; x.fillRect(px - 25, H - 53, 50, 26);
        x.fillStyle = "#8b97ad"; x.beginPath(); x.roundRect(px - 42, H - 22, 84, 8, 4); x.fill();
      }
      const over = game === "catch" ? lives <= 0 : time <= 0;
      const extra = game === "catch" ? "♥".repeat(Math.max(lives, 0)) : `${Math.max(0, Math.ceil(time))}s`;
      if (`${score}${extra}${over}` !== shown) { shown = `${score}${extra}${over}`; setHud({ score, extra, over }); }
      if (over) {
        try {
          if (score > (+localStorage.getItem(`best-${game}`) || 0)) localStorage.setItem(`best-${game}`, score);
        } catch {}
        setBest((b) => Math.max(b, score));
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      c.removeEventListener("pointerdown", tap); c.removeEventListener("pointermove", move);
      removeEventListener("keydown", press); removeEventListener("keyup", lift);
    };
  }, [game, run]);

  const pick = (g) => { setGame(g); setRun(0); setHud({ score: 0, extra: "", over: false }); };
  const g = GAMES[game];

  return (
    <>
      <button className="btn sun" onClick={() => dialog.current.showModal()}>Play games</button>
      <dialog ref={dialog} className="sheet arcade" onClose={() => pick(game)}>
        <h2>Yes, you're unemployed. So spend your time here.</h2>
        <div className="tabs">
          {Object.entries(GAMES).map(([id, v]) => (
            <button key={id} className={`btn ${id === game ? "" : "ghost"}`} onClick={() => pick(id)}>{v.name}</button>
          ))}
        </div>
        {game === "run" && <Runner />}
        <p className="hud" style={game === "run" ? { display: "none" } : undefined}><span>{hud.score} {g.unit}</span><span>{hud.extra}</span><span>Best {best}</span></p>
        <div className="stage" style={game === "run" ? { display: "none" } : undefined}>
          <canvas ref={canvas} width={W * 2} height={H * 2} />
          {(!run || hud.over) && (
            <div className="overlay">
              <p>{hud.over ? `${hud.score} ${g.unit}. Still unemployed, but skilled.` : g.how}</p>
              <button className="btn sun" onClick={() => { setHud({ score: 0, extra: "", over: false }); setRun((r) => r + 1); }}>
                {hud.over ? "Play again" : "Start"}
              </button>
            </div>
          )}
        </div>
        <button className="btn ghost" onClick={() => dialog.current.close()}>Close</button>
      </dialog>
    </>
  );
}
