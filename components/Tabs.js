"use client";
import { useState } from "react";

// Phone only: switches which panel sits in the bottom sheet.
const TABS = [["wall", "Build"], ["why", "Why"], ["jobs", "Hiring"]];

export default function Tabs() {
  const [tab, setTab] = useState("wall");
  const pick = (id) => { setTab(id); document.documentElement.dataset.tab = id; };
  return (
    <nav className="tabs-bar glass" role="tablist" aria-label="Sections">
      {TABS.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={tab === id} onClick={() => pick(id)}>{label}</button>
      ))}
    </nav>
  );
}
