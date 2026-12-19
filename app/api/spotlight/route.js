import { createHash } from "crypto";
import { addSpot, spotsToday } from "@/lib/db";

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const fail = (error, status = 400) => Response.json({ error }, { status });

export async function POST(req) {
  const d = await req.json().catch(() => null);
  if (!d) return fail("Bad request");
  if (d.website) return Response.json({ ok: true });
  const name = clean(d.name, 40), tagline = clean(d.tagline, 80), contact = clean(d.contact, 120);
  let url = clean(d.url, 200);
  if (!name || !tagline) return fail("Add a name and a one-line description.");
  if (!contact) return fail("Add an email or handle so I can reach you.");
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try { if (!/^https?:$/.test(new URL(url).protocol)) throw 0; } catch { return fail("That link looks broken."); }

  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const ip_hash = createHash("sha256").update(ip + (process.env.IP_SALT || "")).digest("hex");
  if ((await spotsToday(ip_hash)) >= 2) return fail("You've already sent two today. Try tomorrow.", 429);

  await addSpot({ name, tagline, url, contact, ip_hash });
  return Response.json({ ok: true });
}