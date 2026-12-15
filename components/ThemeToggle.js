"use client";

export default function ThemeToggle() {
  function toggle(e) {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch {}
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    root.style.setProperty("--tx", `${e.clientX}px`);
    root.style.setProperty("--ty", `${e.clientY}px`);
    document.startViewTransition(apply);
  }
  return (
    <button className="toggle glass" onClick={toggle} aria-label="Switch between day and night">
      <span className="sunmoon" />
    </button>
  );
}
