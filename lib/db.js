import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
const sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

// Local preview only: without Supabase keys, `npm run dev` keeps data in memory.
const mem = (globalThis.__mem ??= { posts: [], checkins: new Map() });
function client() {
  if (!sb && process.env.NODE_ENV === "production") throw new Error("Supabase env vars are missing");
  return sb;
}

export async function listPosts(kind) {
  const db = client();
  if (!db) return mem.posts.filter((p) => p.kind === kind).slice(0, 50).map(({ ip_hash, ...p }) => p);
  const { data, error } = await db.from("posts").select("id,kind,name,body,link,created_at")
    .eq("kind", kind).eq("hidden", false).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data;
}

export async function recentCount(ip_hash) {
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const db = client();
  if (!db) return mem.posts.filter((p) => p.ip_hash === ip_hash && p.created_at > since).length;
  const { count, error } = await db.from("posts").select("id", { count: "exact", head: true })
    .eq("ip_hash", ip_hash).gt("created_at", since);
  if (error) throw error;
  return count;
}

export async function addPost(post) {
  const db = client();
  if (!db) return void mem.posts.unshift({ ...post, id: Date.now(), created_at: new Date().toISOString() });
  const { error } = await db.from("posts").insert(post);
  if (error) throw error;
}

export async function checkinCount() {
  const db = client();
  if (!db) return mem.checkins.size;
  const { count, error } = await db.from("checkins").select("visitor_id", { count: "exact", head: true });
  if (error) throw error;
  return count;
}

export async function addCheckin(visitor_id, country = null) {
  const db = client();
  if (!db) return void mem.checkins.set(visitor_id, country);
  const { error } = await db.from("checkins").upsert({ visitor_id, country }, { onConflict: "visitor_id", ignoreDuplicates: true });
  if (error) throw error;
}

// ---- players (people who opened the games) and the runner leaderboard ----
export async function addPlayer(visitor_id) {
  const db = client();
  if (!db) return void (mem.players ??= new Set()).add(visitor_id);
  const { error } = await db.from("players").upsert({ visitor_id }, { onConflict: "visitor_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function playerCount() {
  const db = client();
  if (!db) return (mem.players ??= new Set()).size;
  const { count, error } = await db.from("players").select("visitor_id", { count: "exact", head: true });
  if (error) throw error;
  return count;
}

export async function addScore(row) {
  const db = client();
  if (!db) return void (mem.scores ??= []).unshift({ ...row, id: Date.now(), created_at: new Date().toISOString() });
  const { error } = await db.from("scores").insert(row);
  if (error) throw error;
}

export async function recentScores(ip_hash) {
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const db = client();
  if (!db) return (mem.scores ??= []).filter((s) => s.ip_hash === ip_hash && s.created_at > since).length;
  const { count, error } = await db.from("scores").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gt("created_at", since);
  if (error) throw error;
  return count;
}

export async function topScores() {
  const db = client();
  if (!db) return [...(mem.scores ??= [])].sort((a, b) => b.meters - a.meters).slice(0, 10).map(({ ip_hash, ...s }) => s);
  const { data, error } = await db.from("scores").select("id,name,meters,offers,link").order("meters", { ascending: false }).limit(10);
  if (error) throw error;
  return data;
}

export async function countryCounts() {
  const db = client();
  if (!db) {
    const m = {};
    for (const c of mem.checkins.values()) m[c || "??"] = (m[c || "??"] || 0) + 1;
    return Object.entries(m).map(([country, visits]) => ({ country, visits })).sort((a, b) => b.visits - a.visits);
  }
  const { data, error } = await db.from("country_counts").select("country,visits");
  if (error) throw error;
  return data;
}

// ---- spotlight (free 48h product shelf) ----
export const SLOTS = 5;
export async function listSpots() {
  const db = client();
  const now = new Date().toISOString();
  if (!db) return (mem.spots ??= []).filter((s) => s.status === "live" && s.expires_at > now).slice(0, SLOTS).map(({ contact, ip_hash, ...s }) => s);
  const { data, error } = await db.from("spotlights").select("id,name,tagline,url")
    .eq("status", "live").gt("expires_at", now).order("starts_at", { ascending: true }).limit(SLOTS);
  if (error) throw error;
  return data;
}
export async function addSpot(row) {
  const db = client();
  if (!db) return void (mem.spots ??= []).unshift({ ...row, id: Date.now(), status: "pending", created_at: new Date().toISOString() });
  const { error } = await db.from("spotlights").insert(row);
  if (error) throw error;
}
export async function spotsToday(ip_hash) {
  const since = new Date(Date.now() - 864e5).toISOString();
  const db = client();
  if (!db) return (mem.spots ??= []).filter((s) => s.ip_hash === ip_hash && s.created_at > since).length;
  const { count, error } = await db.from("spotlights").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gt("created_at", since);
  if (error) throw error;
  return count;
}

// ---- return tracking ----
// A visit = the first page load after 30+ minutes away. Refreshes and quick re-opens are ignored,
// but coming back later the same day counts as another visit.
const GAP = 30 * 60 * 1000;
export async function addVisit(visitor_id) {
  const db = client();
  const now = Date.now();
  if (!db) {
    const log = (mem.visits ??= []);
    const last = log.filter((v) => v.visitor_id === visitor_id).at(-1);
    if (!last || now - last.at > GAP) log.push({ visitor_id, at: now });
    return;
  }
  const { data, error } = await db.from("visit_log").select("created_at").eq("visitor_id", visitor_id)
    .order("created_at", { ascending: false }).limit(1);
  if (error) throw error;
  if (data[0] && now - Date.parse(data[0].created_at) <= GAP) return;
  const { error: e2 } = await db.from("visit_log").insert({ visitor_id });
  if (e2) throw e2;
}