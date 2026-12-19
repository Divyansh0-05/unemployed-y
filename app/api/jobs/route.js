import { jobsFor } from "@/lib/jobs";
export async function GET(req) {
  const role = new URL(req.url).searchParams.get("role");
  return Response.json({ jobs: await jobsFor(role) }, { headers: { "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=86400" } });
}