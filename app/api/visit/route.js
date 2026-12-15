import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { addCheckin, checkinCount } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ count: await checkinCount() });
}

// One count per browser: a long-lived cookie marks a browser that was already counted.
export async function POST() {
  const jar = await cookies();
  const id = jar.get("uoe")?.value;
  if (!/^[0-9a-f-]{36}$/.test(id || "")) {
    const fresh = randomUUID();
    await addCheckin(fresh);
    jar.set("uoe", fresh, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 * 5, path: "/" });
  }
  return Response.json({ count: await checkinCount() });
}
