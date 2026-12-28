import { db } from "@/db";
import { erStatus } from "@/db/schema";

export const dynamic = "force-dynamic";
export async function GET() {
  const [row] = await db.select().from(erStatus).limit(1);
  return Response.json(row ? { waitMinutes: row.waitMinutes, updatedAt: row.updatedAt } : null, { headers: { "Cache-Control": "no-store" } });
}
