"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function usePost(kind, done) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, ...Object.fromEntries(new FormData(form)) }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      form.reset();
      router.refresh();
      done?.();
    } catch (err) {
      setMsg(err.message || "Couldn't post. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return { submit, msg, busy };
}

export const Who = ({ name }) => (
  <b className="who">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
    {name === "the unemployed" || name === "anonymous human" || name === "the <del>un</del>employed" ? <>the <del>un</del>employed</> : name}
  </b>
);

export const Trap = () => <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />;

export function WhyBody({ posts }) {
  const { submit, msg, busy } = usePost("why");
  return (
    <>
      <ul className="feed">
        {posts.length === 0 && <li className="empty">No excuses yet. Yours can be the first.</li>}
        {posts.map((p) => (
          <li key={p.id} className="bubble"><Who name={p.name} />{p.body}</li>
        ))}
      </ul>
      <form onSubmit={submit}>
        <input name="name" placeholder="Name (optional)" maxLength={40} aria-label="Name" />
        <textarea name="body" placeholder="Be honest. Or funny." maxLength={280} rows={2} required aria-label="Why are you unemployed?" />
        <Trap />
        <button className="btn" disabled={busy}>{busy ? "Posting" : "Post my reason"}</button>
        {msg && <p role="alert">{msg}</p>}
      </form>
    </>
  );
}

export function Wall({ posts, children, strip }) {
  const dialog = useRef(null);
  const { submit, msg, busy } = usePost("wall", () => dialog.current.close());
  return (
    <section className="wall glass">
      <header>
        <h2>Still unemployed, still building</h2>
        <div className="actions">
          <button className="btn ghost" onClick={() => dialog.current.showModal()}>Add yours</button>
          {children}
          {strip}
        </div>
      </header>
      <ul className="cards">
        {posts.length === 0 && <li className="empty">Show your skills, project or startup here.</li>}
        {posts.map((p) => (
          <li key={p.id} className="card">
            <Who name={p.name} />
            <p>{p.body}</p>
            {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc">{p.link.replace(/^https?:\/\//, "")}</a>}
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="sheet">
        <h2>Show what you can do</h2>
        <form onSubmit={submit}>
          <input name="name" placeholder="Name (optional)" maxLength={40} aria-label="Name" />
          <textarea name="body" placeholder="I can do ___. I built ___." maxLength={280} rows={4} required aria-label="Your skills or project" />
          <input name="link" placeholder="Link (optional)" maxLength={200} aria-label="Link" />
          <Trap />
          <button className="btn" disabled={busy}>{busy ? "Posting" : "Post it"}</button>
          <button type="button" className="btn ghost" onClick={() => dialog.current.close()}>Close</button>
          {msg && <p role="alert">{msg}</p>}
        </form>
      </dialog>
    </section>
  );
}
