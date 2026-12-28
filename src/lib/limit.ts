import "server-only";
import { headers } from "next/headers";

// Small in-memory limiter. It protects a single server; use a shared store such as Redis if you run several.
const hits = new Map<string, number[]>();
export async function tooMany(action: string, max: number, windowMs: number) {
  const h = await headers();
  // The last address is the one our own proxy added. Earlier ones can be made up by the sender.
  const ip = h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? h.get("x-real-ip") ?? "local";
  const key = `${action}:${ip}`, now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k);
  return recent.length > max;
}
