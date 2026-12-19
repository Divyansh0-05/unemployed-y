import { countryCounts } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ rows: await countryCounts() });
}