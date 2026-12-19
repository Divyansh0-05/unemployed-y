"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const SLOTS = 5;

export default function Spotlight({ items }) {
  const dialog = useRef(null);
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const open = SLOTS - items.length;

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/spotlight", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      form.reset(); setSent(true); router.refresh();
    } catch (err) { setMsg(err.message || "Couldn't send. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <div className="spot glass">
      <span className="spot-label">Spotlight</span>
      <div className="spot-row">
        {items.map((s) => (
          <a key={s.id} className="spot-chip" href={s.url} target="_blank" rel="noopener noreferrer nofollow sponsored" title={s.tagline}>
            <b>{s.name}</b><span>{s.tagline}</span>
          </a>
        ))}
        {open > 0 && (
          <button className="spot-chip spot-open" onClick={() => { setSent(false); dialog.current.showModal(); }}>
            {open} {open === 1 ? "spot" : "spots"} open. Feature yours free
          </button>
        )}
      </div>
      <dialog ref={dialog} className="sheet">
        <h2>Feature your product</h2>
        {sent ? (
          <>
            <p>Got it. I check every submission by hand. If it fits, it goes live for 48 hours.</p>
            <button className="btn" onClick={() => dialog.current.close()}>Close</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <small>Free for 48 hours. Only products and projects, no spam.</small>
            <input name="name" placeholder="Product name" maxLength={40} required aria-label="Product name" />
            <input name="tagline" placeholder="One line: what it does" maxLength={80} required aria-label="One line description" />
            <input name="url" placeholder="Link" maxLength={200} required aria-label="Link" />
            <input name="contact" placeholder="Your email or X/Insta handle (private)" maxLength={120} required aria-label="Contact, not shown publicly" />
            <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn" disabled={busy}>{busy ? "Sending" : "Send for review"}</button>
            <button type="button" className="btn ghost" onClick={() => dialog.current.close()}>Close</button>
            {msg && <p role="alert">{msg}</p>}
          </form>
        )}
      </dialog>
    </div>
  );
}