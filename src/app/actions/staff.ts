"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { appointments, erStatus, messages } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import type { Result } from "./public";

const STATUSES = ["booked", "arrived", "done", "cancelled"] as const;
export async function setStatus(id: string, status: (typeof STATUSES)[number]): Promise<Result> {
  await requireStaff();
  if (!STATUSES.includes(status)) return { ok: false, error: "Unknown status." };
  try {
    await db.update(appointments).set({ status }).where(eq(appointments.id, String(id)));
  } catch {
    return { ok: false, error: "That time has been given to someone else, so this visit cannot be reopened." };
  }
  revalidatePath("/staff"); revalidatePath("/account");
  return { ok: true };
}
export async function setHandled(id: string, handled: boolean): Promise<Result> {
  await requireStaff();
  await db.update(messages).set({ handled: !!handled }).where(eq(messages.id, String(id)));
  revalidatePath("/staff");
  return { ok: true };
}
export async function setWait(minutes: number): Promise<Result> {
  await requireStaff();
  const waitMinutes = Math.round(Number(minutes));
  if (!Number.isFinite(waitMinutes) || waitMinutes < 0 || waitMinutes > 600) return { ok: false, error: "Enter a wait between 0 and 600 minutes." };
  await db.insert(erStatus).values({ id: 1, waitMinutes, updatedAt: Date.now() }).onConflictDoUpdate({ target: erStatus.id, set: { waitMinutes, updatedAt: Date.now() } });
  revalidatePath("/emergency"); revalidatePath("/staff"); revalidatePath("/");
  return { ok: true };
}
