import Scene from "@/components/Scene";
import Cursor from "@/components/Cursor";
import NekoPet from "@/components/NekoPet";
import Counter from "@/components/Counter";
import ThemeToggle from "@/components/ThemeToggle";
import Tabs from "@/components/Tabs";
import Games from "@/components/Games";
import { Why, Wall } from "@/components/Posts";
import { listPosts, checkinCount } from "@/lib/db";
import { latestJobs } from "@/lib/jobs";

export const dynamic = "force-dynamic";

const ago = (t) => {
  const d = Math.floor((Date.now() / 1000 - t) / 86400);
  return d < 1 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export default async function Home() {
  const [why, wall, count, jobs] = await Promise.all([listPosts("why"), listPosts("wall"), checkinCount(), latestJobs()]);
  return (
    <>
      <Scene />
      <Cursor />
      <NekoPet />
      <main>
        <div className="top">
          <h1>Unemployed on Earth</h1>
          <Counter initial={count} />
          <ThemeToggle />
        </div>
        <Tabs />
        <Why posts={why} />
        <Wall posts={wall}><Games /></Wall>
        <aside className="panel glass jobs">
          <h2>10 startups hiring</h2>
          <ol className="feed">
            {jobs.map((j) => (
              <li key={j.id}>
                <a href={j.url} target="_blank" rel="noopener noreferrer">{j.title}</a>
                <small>{ago(j.time)}</small>
              </li>
            ))}
            {jobs.length === 0 && <li className="empty">The job list didn't load. Refresh in a minute.</li>}
          </ol>
          <small>Latest Y Combinator job posts on Hacker News</small>
        </aside>
      </main>
    </>
  );
}
