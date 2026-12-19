import Scene from "@/components/Scene";
import Cursor from "@/components/Cursor";
import NekoPet from "@/components/NekoPet";
import Counter from "@/components/Counter";
import ThemeToggle from "@/components/ThemeToggle";
import Tabs from "@/components/Tabs";
import Jobs from "@/components/Jobs";
import Left from "@/components/Left";
import Games from "@/components/Games";
import { Wall } from "@/components/Posts";
import { listPosts, checkinCount, listSpots} from "@/lib/db";
import { jobsFor, ROLES } from "@/lib/jobs";
import Spotlight from "@/components/Spotlight";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const has = sp?.m !== undefined;
  const m = Math.max(0, Math.min(5000, Math.floor(+sp?.m) || 0));
  const image = `/api/og${has ? `?m=${m}` : ""}`;
  const title = has ? `I ran ${m} m away from recruiters` : "Unemployed on Earth";
  const description = has ? "Can you beat my score? Ghost the recruiter on Unemployed on Earth." : "See who dropped by, say why, show what you can build, play while you wait.";
  return {
    title, description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function Home() {
  const [why, earn, wall, count, jobs, spots] = await Promise.all([listPosts("why"), listPosts("earn"), listPosts("wall"), checkinCount(), jobsFor(ROLES[0].id), listSpots()]);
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
        <Left why={why} earn={earn} />
        <div className="center">
          <Spotlight items={spots} />
          <Wall posts={wall}><Games /></Wall>
        </div>
        <Jobs roles={ROLES.map(({ id, label }) => ({ id, label }))} first={jobs} />
      </main>
    </>
  );
}