"use client";
import { useEffect, useRef, useState } from "react";

const W = 360, H = 480, HOR = 150, GROUND = 418, LANE = 118;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const WALLS = [
  "10 YRS\nREACT", "FRESHER ONLY\n3 YRS EXP", "UNPAID\nGREAT EXPOSURE", "WE ARE\nA FAMILY",
  "ROCKSTAR\nNINJA GURU", "STIPEND\nRS 0", "5 ROUNDS\nNO REPLY", "WILL GET\nBACK TO YOU",
];
const ROASTS = [
  ["We'll keep your CV on file.", "Translation: the recycle bin."],
  ["Great culture, we're like a family!", "Translation: unpaid overtime."],
  ["We need a fresher with 5 years of experience.", "Translation: nobody read our own job post."],
  ["Can you start tomorrow? We'll discuss salary later.", "Translation: there is no salary."],
  ["We'll get back to you in 2 days.", "Translation: you were ghosted before the call ended."],
  ["Our rockstar ninja role is perfect for you!", "Translation: one person, four jobs."],
  ["Send your CV, then fill the same details in our portal.", "Translation: we never opened the CV."],
];
const RANKS = [[0, "Ghosted before round one"], [150, "Cold mail survivor"], [400, "LinkedIn warrior"], [800, "Recruiters fear you"]];

// 3D-looking lane runner: perspective road, crate obstacles, ghost power-up
export default function Runner() {
  const canvas = useRef(null);
  const [run, setRun] = useState(0);
  const [hud, setHud] = useState({ m: 0, offers: 0, lives: 3, ghost: 0 });
  const [end, setEnd] = useState(null);
  const [best, setBest] = useState(0);

  useEffect(() => {
    try { setBest(+localStorage.getItem("best-run") || 0); } catch {}
    const c = canvas.current, x = c.getContext("2d");
    x.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    const playing = run > 0;
    const night = () => document.documentElement.dataset.theme === "dark";
    const skyline = Array.from({ length: 24 }, (_, i) => ({ x: i * 16 - 8, w: rand(12, 24), h: rand(12, 50) }));
    const font = (px, weight = 800) => `${weight} ${px}px "Manrope Variable", system-ui, sans-serif`;
    let frame, last = performance.now(), t = 0, lane = 1, laneX = 1, speed = playing ? 7 : 5;
    let dist = 0, offers = 0, lives = 3, ghost = 0, hurt = 0, shake = 0, wait = 0.6, shown = "", x0 = 0;
    let things = [], pops = [];

    const U = (z) => 1 / z;
    const Y = (u) => HOR + (GROUND - HOR) * u;
    const LX = (l, u) => W / 2 + (l - 1) * LANE * u;
    const pop = (l, text) => pops.push({ x: LX(l, 1), y: GROUND - 80, text, life: 1 });

    const spawnRow = () => {
      const free = Math.floor(rand(0, 3));
      for (let l = 0; l < 3; l++) if (l !== free && Math.random() < 0.78) things.push({ k: "wall", lane: l, z: 17, text: pick(WALLS) });
      const r = Math.random();
      if (r < 0.55) for (const dz of [0, 1.6, 3.2]) things.push({ k: "coin", lane: free, z: 17 + dz });
      else if (r < 0.63) things.push({ k: "ghost", lane: free, z: 17 });
    };

    const crate = (th) => {
      const u = U(th.z), cx = LX(th.lane, u), g = Y(u), w = 108 * u, h = 76 * u, d = 24 * u;
      x.fillStyle = "rgba(0,0,0,.28)"; x.beginPath(); x.ellipse(cx + 6 * u, g, w * 0.62, 8 * u, 0, 0, 7); x.fill();
      if (th.lane !== 1) { // side face turned towards the middle of the road
        const s = th.lane === 0 ? 1 : -1;
        x.fillStyle = "#a3262b"; x.beginPath();
        x.moveTo(cx + s * w / 2, g - h); x.lineTo(cx + s * w * 0.43, g - h - d);
        x.lineTo(cx + s * w * 0.43, g - d * 0.5); x.lineTo(cx + s * w / 2, g); x.fill();
      }
      const grad = x.createLinearGradient(0, g - h, 0, g);
      grad.addColorStop(0, "#ff6a6a"); grad.addColorStop(1, "#d93a40");
      x.fillStyle = grad; x.beginPath(); x.roundRect(cx - w / 2, g - h, w, h, 4 * u); x.fill();
      x.fillStyle = "#ff9e9e"; x.beginPath();
      x.moveTo(cx - w / 2, g - h); x.lineTo(cx + w / 2, g - h);
      x.lineTo(cx + w * 0.43, g - h - d); x.lineTo(cx - w * 0.43, g - h - d); x.fill();
      x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(cx - w / 2, g - h, w, 3 * u);
      if (u > 0.3) {
        const fs = 11.5 * u, lines = th.text.split("\n");
        x.font = font(fs); x.textAlign = "center"; x.fillStyle = "#fff";
        lines.forEach((ln, i) => x.fillText(ln, cx, g - h / 2 + (i - (lines.length - 1) / 2) * fs * 1.3 + fs * 0.35));
      }
    };

    const coin = (th) => {
      const u = U(th.z), cx = LX(th.lane, u), g = Y(u), r = 17 * u, lift = 26 * u + Math.sin(t * 4 + th.z) * 3 * u;
      x.fillStyle = "rgba(0,0,0,.25)"; x.beginPath(); x.ellipse(cx, g, r * 0.9, 5 * u, 0, 0, 7); x.fill();
      const sq = Math.max(0.15, Math.abs(Math.cos(t * 3 + th.z)));
      x.fillStyle = "#ffcf3a"; x.beginPath(); x.ellipse(cx, g - lift, r * sq, r, 0, 0, 7); x.fill();
      x.strokeStyle = "#b8860b"; x.lineWidth = 2 * u; x.stroke();
      if (sq > 0.5 && u > 0.35) { x.fillStyle = "#8a6200"; x.font = font(14 * u); x.textAlign = "center"; x.fillText("$", cx, g - lift + 5 * u); }
    };

    const ghostItem = (th) => {
      const u = U(th.z), cx = LX(th.lane, u), g = Y(u) - 32 * u + Math.sin(t * 3) * 4 * u;
      const glow = x.createRadialGradient(cx, g, 0, cx, g, 34 * u);
      glow.addColorStop(0, "rgba(120,200,255,.9)"); glow.addColorStop(1, "rgba(120,200,255,0)");
      x.fillStyle = glow; x.beginPath(); x.arc(cx, g, 34 * u, 0, 7); x.fill();
      x.font = font(30 * u, 400); x.textAlign = "center"; x.fillStyle = "#fff"; x.fillText("\u{1F47B}", cx, g + 10 * u);
    };

    const runner = (px) => {
      x.save();
      x.globalAlpha = ghost > 0 ? 0.55 : hurt > 0 && Math.floor(t * 18) % 2 ? 0.35 : 1;
      x.fillStyle = "rgba(0,0,0,.3)"; x.beginPath(); x.ellipse(px, GROUND + 2, 22, 6, 0, 0, 7); x.fill();
      const s = Math.sin(t * 16) * 4;
      x.fillStyle = "#1d2a47"; x.beginPath(); x.roundRect(px - 13, GROUND - 24, 10, 24 + s, 4); x.fill();
      x.beginPath(); x.roundRect(px + 3, GROUND - 24, 10, 24 - s, 4); x.fill();
      x.fillStyle = "#f4f4f4"; x.fillRect(px - 14, GROUND - 3 + s, 12, 4); x.fillRect(px + 2, GROUND - 3 - s, 12, 4);
      x.fillStyle = "#2f7be8"; x.beginPath(); x.roundRect(px - 16, GROUND - 56, 32, 36, 11); x.fill();
      x.fillStyle = "#1c4fa8"; x.beginPath(); x.roundRect(px - 12, GROUND - 52, 24, 26, 6); x.fill();
      x.fillStyle = "#ffcf3a"; x.fillRect(px - 12, GROUND - 40, 24, 3);
      x.fillStyle = "#f0c29a"; x.beginPath(); x.arc(px - 19, GROUND - 38 - s, 4.5, 0, 7); x.arc(px + 19, GROUND - 38 + s, 4.5, 0, 7); x.fill();
      x.fillStyle = "#2b1d16"; x.beginPath(); x.arc(px, GROUND - 66, 11, 0, 7); x.fill();
      x.restore();
      if (ghost > 0) {
        x.strokeStyle = `rgba(140,215,255,${0.5 + 0.3 * Math.sin(t * 8)})`; x.lineWidth = 3;
        x.beginPath(); x.ellipse(px, GROUND - 34, 32, 44, 0, 0, 7); x.stroke();
      }
    };

    const scene = () => {
      const dark = night();
      const sky = x.createLinearGradient(0, 0, 0, HOR);
      sky.addColorStop(0, dark ? "#060d26" : "#5aa2f0"); sky.addColorStop(1, dark ? "#26407f" : "#d6ebff");
      x.fillStyle = sky; x.fillRect(-12, -12, W + 24, HOR + 12);
      x.fillStyle = dark ? "#0b1535" : "#9cc3ea";
      for (const b of skyline) x.fillRect(b.x, HOR - b.h, b.w, b.h + 1);
      x.fillStyle = dark ? "#10261c" : "#5fae3d"; x.fillRect(-12, HOR, W + 24, H - HOR + 12);
      const road = x.createLinearGradient(0, HOR, 0, H);
      road.addColorStop(0, dark ? "#141a2c" : "#5a6278"); road.addColorStop(1, dark ? "#252d47" : "#3f465a");
      const half = 1.62 * LANE * ((H - HOR) / (GROUND - HOR));
      x.fillStyle = road; x.beginPath(); x.moveTo(W / 2, HOR); x.lineTo(W / 2 + half, H); x.lineTo(W / 2 - half, H); x.fill();

      x.fillStyle = "rgba(0,0,0,.09)";
      for (let k = 7; k >= 0; k--) { // alternating grass bands give a feel of speed
        const z1 = Math.max(0.6, 0.6 + k * 3 - (dist % 3)), z2 = 0.6 + k * 3 - (dist % 3) + 1.5;
        if (z2 <= 0.6) continue;
        x.fillRect(-12, Y(U(z2)), W + 24, Y(U(z1)) - Y(U(z2)));
      }
      x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 3;
      for (const s of [-1.5, 1.5]) { x.beginPath(); x.moveTo(W / 2, HOR); x.lineTo(W / 2 + s * LANE * ((H - HOR) / (GROUND - HOR)), H); x.stroke(); }
      const scroll = dist % 2;
      x.strokeStyle = "rgba(255,255,255,.6)"; x.lineCap = "butt";
      for (let k = 8; k >= 0; k--) {
        const z1 = Math.max(0.6, 0.6 + k * 2 - scroll), z2 = 0.6 + k * 2 - scroll + 0.9;
        if (z2 <= 0.6) continue;
        const a = U(z1), b = U(z2);
        x.lineWidth = Math.max(1, 3.2 * a);
        for (const s of [-0.5, 0.5]) { x.beginPath(); x.moveTo(W / 2 + s * LANE * a, Y(a)); x.lineTo(W / 2 + s * LANE * b, Y(b)); x.stroke(); }
      }
      for (let k = 6; k >= 0; k--) {
        const z = 1.3 + k * 3 - (dist % 3);
        if (z < 0.6) continue;
        const u = U(z), g = Y(u);
        for (const s of [-1, 1]) {
          const px = W / 2 + s * 1.95 * LANE * u;
          x.fillStyle = dark ? "#3a4566" : "#2c3550"; x.fillRect(px - 2 * u, g - 120 * u, 4 * u, 120 * u);
          x.fillStyle = dark ? "#ffe9a8" : "#fff4c9";
          if (dark) { const gl = x.createRadialGradient(px, g - 122 * u, 0, px, g - 122 * u, 40 * u); gl.addColorStop(0, "rgba(255,230,150,.55)"); gl.addColorStop(1, "rgba(255,230,150,0)"); x.fillStyle = gl; x.beginPath(); x.arc(px, g - 122 * u, 40 * u, 0, 7); x.fill(); x.fillStyle = "#ffe9a8"; }
          x.beginPath(); x.arc(px, g - 122 * u, 5 * u, 0, 7); x.fill();
        }
      }
    };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now;
      if (!c.offsetParent) return; // dialog is closed
      t += dt;
      if (playing) {
        speed = Math.min(15, 7 + dist / 70);
        dist += speed * dt;
        wait -= dt; if (wait <= 0) { spawnRow(); wait = rand(6, 9) / speed; }
        ghost = Math.max(0, ghost - dt); hurt = Math.max(0, hurt - dt);
      } else dist += 4 * dt;
      laneX += (lane - laneX) * Math.min(1, dt * 14);
      shake = Math.max(0, shake - dt * 3);

      for (const th of things) {
        th.z -= speed * dt;
        if (!playing || th.done || th.z > 1.18 || th.z < 0.72 || Math.abs(th.lane - laneX) > 0.62) continue;
        th.done = true;
        if (th.k === "coin") { offers++; th.gone = true; pop(th.lane, "+1 offer"); }
        else if (th.k === "ghost") { ghost = 4.5; th.gone = true; pop(th.lane, "GHOSTED \u2713\u2713"); }
        else if (ghost > 0) pop(th.lane, "seen \u2713\u2713");
        else if (hurt <= 0) { lives--; hurt = 1; shake = 1; th.gone = true; pop(th.lane, pick(["Rejected", "No reply", "Ouch"])); }
      }
      things = things.filter((th) => th.z > 0.45 && !th.gone);
      for (const p of pops) { p.y -= 40 * dt; p.life -= dt * 1.1; }
      pops = pops.filter((p) => p.life > 0);

      x.save();
      if (shake > 0) x.translate(rand(-1, 1) * shake * 6, rand(-1, 1) * shake * 6);
      scene();
      const draw = (th) => (th.k === "wall" ? crate(th) : th.k === "coin" ? coin(th) : ghostItem(th));
      things.filter((th) => th.z >= 1).sort((a, b) => b.z - a.z).forEach(draw);
      runner(LX(laneX, 1));
      things.filter((th) => th.z < 1).sort((a, b) => b.z - a.z).forEach(draw);
      x.font = font(15); x.textAlign = "center";
      for (const p of pops) {
        x.globalAlpha = Math.min(1, p.life * 2); x.lineWidth = 4; x.strokeStyle = "#10254a"; x.fillStyle = "#fff";
        x.strokeText(p.text, p.x, p.y); x.fillText(p.text, p.x, p.y);
      }
      x.globalAlpha = 1;
      x.restore();

      if (!playing) return;
      const m = Math.floor(dist), key = `${m}|${offers}|${lives}|${Math.ceil(ghost)}`;
      if (key !== shown) { shown = key; setHud({ m, offers, lives: Math.max(0, lives), ghost }); }
      if (lives <= 0) {
        cancelAnimationFrame(frame);
        const [quote, sub] = pick(ROASTS), rank = [...RANKS].reverse().find(([min]) => m >= min)[1];
        try { if (m > (+localStorage.getItem("best-run") || 0)) localStorage.setItem("best-run", m); } catch {}
        setBest((b) => Math.max(b, m));
        const text = `I ran ${m} m away from recruiters and collected ${offers} offers. Rank: ${rank}. Beat me:`;
        setEnd({ m, offers, quote, sub, rank, share: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(location.origin)}` });
      }
    };
    frame = requestAnimationFrame(loop);

    const go = (dir) => { lane = Math.max(0, Math.min(2, lane + dir)); };
    const key = (e) => {
      if (!c.offsetParent) return;
      if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); go(-1); }
      if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); go(1); }
    };
    const down = (e) => { x0 = e.clientX; };
    const up = (e) => {
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 30) return go(dx > 0 ? 1 : -1);
      const r = c.getBoundingClientRect();
      go((e.clientX - r.left) / r.width < 0.5 ? -1 : 1);
    };
    addEventListener("keydown", key);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("keydown", key);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointerup", up);
    };
  }, [run]);

  const start = () => { setEnd(null); setHud({ m: 0, offers: 0, lives: 3, ghost: 0 }); setRun((r) => r + 1); };

  return (
    <>
      <p className="hud">
        <span>{hud.m} m · {hud.offers} offers</span>
        <span>{"\u2665".repeat(hud.lives)}{hud.ghost > 0 && ` \u{1F47B} ${Math.ceil(hud.ghost)}s`}</span>
        <span>Best {best} m</span>
      </p>
      <div className="stage">
        <canvas ref={canvas} width={W * 2} height={H * 2} />
        {(!run || end) && (
          <div className="overlay">
            {end ? (
              <>
                <p className="rank">{end.rank}</p>
                <p>{end.m} m · {end.offers} offers</p>
                <p className="roast"><b>Recruiter:</b> “{end.quote}”<small>{end.sub}</small></p>
                <div className="row">
                  <button className="btn sun" onClick={start}>Play again</button>
                  <a className="btn ghost" href={end.share} target="_blank" rel="noopener noreferrer">Share on X</a>
                </div>
              </>
            ) : (
              <>
                <p>Run from recruiter nonsense. Grab offers. The ghost power-up lets you ghost them back.</p>
                <p className="how">Tap or swipe left and right, or use the arrow keys</p>
                <button className="btn sun" onClick={start}>Start</button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}