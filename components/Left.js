"use client";
import { useEffect, useRef, useState } from "react";
import { WhyBody, Who, Trap, usePost } from "@/components/Posts";
import { IDEAS, TAGS } from "@/lib/ideas";

const VIEWS = [
  { id: "why", label: "Why unemployed?" },
  { id: "earn", label: "Ways to earn money" },
  { id: "tools", label: "Free tools for students" },
];

function Tools() {
  return (
    <ul className="feed earn">
      <li>
        <a href="https://education.github.com/pack" target="_blank" rel="noopener noreferrer">GitHub Student Developer Pack</a>
        <p>Free tools and credits with a student email.</p>
      </li>
    </ul>
  );
}

function Earn({ posts }) {
  const dialog = useRef(null);
  const { submit, msg, busy } = usePost("earn", () => dialog.current.close());
  return (
    <>
      <div className="earn-head">
        <small>Tools and repos people actually use. Check pricing before you pay for anything.</small>
        <button className="btn ghost" onClick={() => dialog.current.showModal()}>Share yours</button>
      </div>
      <div className="feed earn">
        {IDEAS.map((g) => (
          <section key={g.group}>
            <h3>{g.group}</h3>
            <ul>
              {g.items.map((i) => (
                <li key={i.name}>
                  <a href={i.url} target="_blank" rel="noopener noreferrer">{i.name}</a>
                  <span className={`tag ${i.tag}`}>{TAGS[i.tag]}</span>
                  <p>{i.note}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h3>What berozgaar earn from</h3>
          <ul>
            {posts.length === 0 && <li className="empty">Nobody has shared yet. Be the first.</li>}
            {posts.map((p) => (
              <li key={p.id}>
                <Who name={p.name} />
                <p>{p.body}</p>
                {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc">{p.link.replace(/^https?:\/\//, "")}</a>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <dialog ref={dialog} className="sheet">
        <h2>How do you earn?</h2>
        <form onSubmit={submit}>
          <input name="name" placeholder="Name (optional)" maxLength={40} aria-label="Name" />
          <textarea name="body" placeholder="I make ___ using ___." maxLength={280} rows={4} required aria-label="What you do to earn" />
          <input name="link" placeholder="Link or @handle on Insta or X" maxLength={200} aria-label="Link or handle" />
          <Trap />
          <button className="btn" disabled={busy}>{busy ? "Posting" : "Share it"}</button>
          <button type="button" className="btn ghost" onClick={() => dialog.current.close()}>Close</button>
          {msg && <p role="alert">{msg}</p>}
        </form>
      </dialog>
    </>
  );
}

function Menu({ views, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => ref.current?.contains(e.target) || setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = views.find((v) => v.id === value);
  return (
    <div className="menu" ref={ref}>
      <button className="menu-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{current.label}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul className="menu-list" role="listbox">
          {views.map((v) => (
            <li key={v.id}>
              <button role="option" aria-selected={v.id === value} onClick={() => { onChange(v.id); setOpen(false); }}>{v.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Left({ why, earn }) {
  const [view, setView] = useState("why");
  return (
    <section className="panel glass why">
      <Menu views={VIEWS} value={view} onChange={setView} />
      {view === "why" ? <WhyBody posts={why} /> : view === "earn" ? <Earn posts={earn} /> : <Tools />}
    </section>
  );
}