// Hacker News "jobs" feed: hiring posts from Y Combinator startups. Free, no API key.
const HN = "https://hacker-news.firebaseio.com/v0";
const get = (path) =>
  fetch(`${HN}/${path}.json`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) }).then((r) => r.json());

export async function latestJobs() {
  try {
    const ids = await get("jobstories");
    const items = await Promise.all(ids.slice(0, 20).map((id) => get(`item/${id}`)));
    return items
      .filter((i) => i && !i.dead && !i.deleted)
      .sort((a, b) => b.time - a.time)
      .slice(0, 10)
      .map((i) => ({ id: i.id, title: i.title, time: i.time, url: i.url || `https://news.ycombinator.com/item?id=${i.id}` }));
  } catch {
    return [];
  }
}
