import "server-only";
import { and, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { doctors, type Doctor } from "./doctors";
import { addDays, istDayStart, istWeekday } from "./time";

export const SLOT = 30 * 60 * 1000;
const NOTICE = 60 * 60 * 1000; // no bookings inside the next hour
export const HORIZON = 21; // days ahead

function rawSlots(d: Doctor, dayStart: number, now: number) {
  if (!d.days.includes(istWeekday(dayStart))) return [];
  const out: number[] = [];
  for (let t = dayStart + d.hours[0] * 3_600_000; t < dayStart + d.hours[1] * 3_600_000; t += SLOT) if (t > now + NOTICE) out.push(t);
  return out;
}

export function isRealSlot(d: Doctor, at: number, now = Date.now()) {
  return at < addDays(istDayStart(now), HORIZON) && rawSlots(d, istDayStart(at), now).includes(at);
}

export type DaySlots = { day: number; slots: { at: number; free: boolean }[] };
export async function slotsFor(d: Doctor, now = Date.now()): Promise<DaySlots[]> {
  const start = istDayStart(now);
  const rows = await db.select({ at: appointments.startsAt }).from(appointments)
    .where(and(eq(appointments.doctor, d.slug), ne(appointments.status, "cancelled"), gte(appointments.startsAt, start), lt(appointments.startsAt, addDays(start, HORIZON))));
  const taken = new Set(rows.map((r) => r.at));
  return Array.from({ length: HORIZON }, (_, i) => addDays(start, i))
    .map((day) => ({ day, slots: rawSlots(d, day, now).map((at) => ({ at, free: !taken.has(at) })) }))
    .filter((x) => x.slots.length);
}

/** The first free slot for each of the given doctors, in one query. */
export async function nextFree(list: Doctor[] = doctors, now = Date.now()) {
  const start = istDayStart(now);
  const rows = await db.select({ d: appointments.doctor, at: appointments.startsAt }).from(appointments)
    .where(and(inArray(appointments.doctor, list.map((d) => d.slug)), ne(appointments.status, "cancelled"), gte(appointments.startsAt, start)));
  const taken = new Set(rows.map((r) => `${r.d}:${r.at}`));
  const out: Record<string, number | null> = {};
  for (const d of list) {
    out[d.slug] = null;
    for (let i = 0; i < HORIZON && out[d.slug] === null; i++) out[d.slug] = rawSlots(d, addDays(start, i), now).find((at) => !taken.has(`${d.slug}:${at}`)) ?? null;
  }
  return out;
}
