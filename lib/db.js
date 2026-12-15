import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
const sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

// Local preview only: without Supabase keys, `npm run dev` keeps data in memory.
const mem = (globalThis.__mem ??= { posts: [], checkins: new Set() });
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

export async function addCheckin(visitor_id) {
  const db = client();
  if (!db) return void mem.checkins.add(visitor_id);
  const { error } = await db.from("checkins").upsert({ visitor_id }, { onConflict: "visitor_id", ignoreDuplicates: true });
  if (error) throw error;
}
