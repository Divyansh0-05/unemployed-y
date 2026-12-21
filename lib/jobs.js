export const ROLES = [
  { id: "fullstack", label: "Full stack", q: "full stack", muse: "Software Engineering" },
  { id: "ai", label: "AI engineer", q: "machine learning", muse: "Data Science" },
  { id: "fullai", label: "Full stack + AI", q: "ai engineer", muse: "Software Engineering" },
  { id: "data", label: "Data scientist", q: "data scientist", muse: "Data Science" },
  { id: "frontend", label: "Frontend", q: "frontend", muse: "Software Engineering" },
  { id: "backend", label: "Backend", q: "backend", muse: "Software Engineering" },
  { id: "devops", label: "DevOps", q: "devops", muse: "Software Engineering" },
  { id: "mobile", label: "Mobile", q: "mobile developer", muse: "Software Engineering" },
];

const FRESH = /\b(intern(ship)?|junior|jr\.?|fresher|entry[- ]level|graduate|trainee|apprentice|associate|new grad|early career)\b/i;
const SENIOR = /\b(senior|sr\.?|lead|staff|principal|manager|head|director|architect|vp)\b/i;

const get = (url) =>
  fetch(url, { next: { revalidate: 43200 }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
const q = encodeURIComponent;

const sources = {
  Remotive: async (r) => (await get(`https://remotive.com/api/remote-jobs?search=${q(r.q)}&limit=60`)).jobs
    .map((j) => ({ id: `rm${j.id}`, title: j.title, company: j.company_name, url: j.url, where: j.candidate_required_location, time: Date.parse(j.publication_date) })),
  Jobicy: async (r) => (await get(`https://jobicy.com/api/jobs?count=50&tag=${q(r.q)}`)).jobs
    .map((j) => ({ id: `jc${j.id}`, title: j.jobTitle, company: j.companyName, url: j.url, where: [].concat(j.jobGeo || "").join(", "), time: Date.parse(j.pubDate), level: String(j.jobLevel || "") })),
  "The Muse": async (r) => (await get(`https://www.themuse.com/api/public/jobs?page=1&level=${q("Entry Level")}&category=${q(r.muse)}`)).results
    .map((j) => ({ id: `mu${j.id}`, title: j.name, company: j.company?.name, url: j.refs?.landing_page, where: (j.locations || []).map((l) => l.name).join(", "), time: Date.parse(j.publication_date), level: "entry" })),
  Adzuna: async (r) => {
    const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key } = process.env;
    if (!id || !key) return [];
    return (await get(`https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${id}&app_key=${key}&results_per_page=40&sort_by=date&what=${q(r.q)}`)).results
      .map((j) => ({ id: `az${j.id}`, title: j.title, company: j.company?.display_name, url: j.redirect_url, where: j.location?.display_name, time: Date.parse(j.created) }));
  },
};

const isFresh = (j) => FRESH.test(j.title) || /entry|junior|intern|graduate/i.test(j.level || "");
const clean = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();

// Every job belongs to exactly ONE role, so the same listing never shows up under several chips.
// Most specific first. Titles that match nothing technical (sales, support, ops...) are dropped.
const RULES = [
  ["fullai", /(full[- ]?stack.*\b(ai|ml|llm|genai|machine learning)\b)|(\b(ai|ml|llm|genai|machine learning)\b.*full[- ]?stack)/],
  ["ai", /\b(ai|a\.i\.|ml|machine learning|deep learning|llm|genai|generative|nlp|computer vision|prompt)\b/],
  ["data", /\bdata (scientist|science|analyst|engineer)|\banalytics\b|\bbi (developer|engineer)\b|\bstatistic/],
  ["mobile", /\b(mobile|android|ios|flutter|react native|swift|kotlin)\b/],
  ["devops", /\b(devops|sre|site reliability|platform engineer|cloud|infrastructure|kubernetes)\b/],
  ["fullstack", /full[- ]?stack/],
  ["frontend", /front[- ]?end|\b(react|vue|angular|next\.?js|ui engineer|ui developer|web developer)\b/],
  ["backend", /back[- ]?end|\b(node(\.?js)?|python|java|golang|go developer|\.net|django|rails|ruby|php|api)\b/],
];
const TECH = /\b(software|developer|engineer|programmer|swe|sde)\b/i;
const NOT_TECH = /\b(support|sales|customer|marketing|recruiter|account (manager|executive)|success|operations|specialist|representative|assistant|writer|designer)\b/i;

export function roleOf(title) {
  const t = String(title || "").toLowerCase();
  for (const [id, re] of RULES) if (re.test(t) && !NOT_TECH.test(t)) return id;
  return TECH.test(t) && !NOT_TECH.test(t) ? "fullstack" : null; // plain "Software Engineer" -> full stack
}

export function pick(lists, limit = 10, roleId) {
  // Freshers first, never seniors, newest first, sources mixed round-robin.
  const seen = new Set();
  const ranked = Object.entries(lists).map(([source, jobs]) => {
    const ok = jobs
      .filter((j) => j.title && j.url && !SENIOR.test(j.title) && (!roleId || roleOf(j.title) === roleId))
      .map((j) => ({ ...j, source, title: clean(j.title), company: clean(j.company), fresh: isFresh(j) }))
      .filter((j) => { // same job from two boards, or posted twice
        const key = `${j.company}|${j.title}`.toLowerCase();
        if (seen.has(j.url) || seen.has(key)) return false;
        seen.add(j.url); seen.add(key);
        return true;
      });
    const byTime = (a, b) => (b.time || 0) - (a.time || 0);
    return [...ok.filter((j) => j.fresh).sort(byTime), ...ok.filter((j) => !j.fresh).sort(byTime)];
  });
  const out = [];
  for (let i = 0; out.length < limit && ranked.some((l) => l[i]); i++)
    for (const l of ranked) if (l[i] && out.length < limit) out.push(l[i]);
  return out;
}

export async function jobsFor(roleId) {
  const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
  const names = Object.keys(sources);
  const res = await Promise.allSettled(names.map((n) => sources[n](role)));
  const lists = {};
  res.forEach((x, i) => { if (x.status === "fulfilled" && x.value.length) lists[names[i]] = x.value; });
  return pick(lists, 10, role.id);
}