import { createHash } from "crypto";
import { addPost, recentCount } from "@/lib/db";

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const fail = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req) {
  const data = await req.json().catch(() => null);
  if (!data) return fail("Bad request");
  if (data.website) return Response.json({ ok: true }); // honeypot: bots fill this

  const kind = ["wall", "earn"].includes(data.kind) ? data.kind : "why";
  const name = clean(data.name, 40) || "the unemployed";
  const body = clean(data.body, 280);
  let link = clean(data.link, 200) || null;
  if (!body) return fail("Write something first.");
  if (link) {
    if (!/^https?:\/\//i.test(link)) link = `https://${link}`;
    try { new URL(link); } catch { return fail("That link looks broken."); }
  }

  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const ip_hash = createHash("sha256").update(ip + (process.env.IP_SALT || "")).digest("hex");
  if ((await recentCount(ip_hash)) >= 3) return fail("Slow down. Try again in 10 minutes.", 429);

  await addPost({ kind, name, body, link: kind !== "why" ? link : null, ip_hash });
  return Response.json({ ok: true });
}
