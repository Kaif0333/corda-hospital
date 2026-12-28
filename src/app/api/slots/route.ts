import { doctorBySlug } from "@/lib/doctors";
import { slotsFor } from "@/lib/slots";

export async function GET(req: Request) {
  const d = doctorBySlug(new URL(req.url).searchParams.get("doctor") ?? "");
  if (!d) return Response.json({ error: "Unknown doctor" }, { status: 404 });
  return Response.json(await slotsFor(d), { headers: { "Cache-Control": "no-store" } });
}
