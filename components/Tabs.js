"use client";
import { useState } from "react";

// Phone only: switches the panel in the bottom sheet, and grows or shrinks the sheet.
const TABS = [["wall", "Build"], ["why", "Why"], ["jobs", "Hiring"]];

export default function Tabs() {
  const [tab, setTab] = useState("wall");
  const [big, setBig] = useState(false);
  const pick = (id) => { setTab(id); document.documentElement.dataset.tab = id; };
  const grow = () => { setBig(!big); document.documentElement.dataset.sheet = big ? "mid" : "full"; };
  return (
    <nav className="tabs-bar glass" role="tablist" aria-label="Sections">
      {TABS.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={tab === id} onClick={() => pick(id)}>{label}</button>
      ))}
      <button className="grow" onClick={grow} aria-expanded={big} aria-label={big ? "Shrink panel" : "Expand panel"}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 15l6-6 6 6" /></svg>
      </button>
    </nav>
  );
}