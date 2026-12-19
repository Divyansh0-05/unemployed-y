import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { addCheckin, addVisit, checkinCount } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ count: await checkinCount() });
}

export async function POST(req) {
  const jar = await cookies();
  const id = jar.get("uoe")?.value;
  if (/^[0-9a-f-]{36}$/.test(id || "")) {
    await addVisit(id);
  } else {
    const fresh = randomUUID();
    const c = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
    await addCheckin(fresh, /^[A-Z]{2}$/.test(c) ? c : null);
    await addVisit(fresh);
    jar.set("uoe", fresh, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 * 5, path: "/" });
  }
  return Response.json({ count: await checkinCount() });
}