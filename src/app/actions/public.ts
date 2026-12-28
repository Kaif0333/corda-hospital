"use server";
import { randomInt, randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { appointments, messages, users } from "@/db/schema";
import { currentUser, endSession, startSession } from "@/lib/auth";
import { doctorBySlug } from "@/lib/doctors";
import { tooMany } from "@/lib/limit";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isRealSlot } from "@/lib/slots";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; fields?: Record<string, string> };
const MIN = 60_000;
const BUSY = "That is a lot of tries in a short time. Please wait a few minutes, or call us.";

const name = z.string().trim().min(2, "Enter your full name.").max(80, "Use a shorter name.");
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{8,18}$/, "Enter a phone number we can reach you on, with 10 digits or more.");
const email = z.email("Enter an email address like name@example.com.").trim().toLowerCase().max(120);
const password = z.string().min(10, "Use at least 10 characters.").max(200);

function invalid(e: z.ZodError): Result<never> {
  const fields: Record<string, string> = {};
  for (const i of e.issues) fields[String(i.path[0])] ??= i.message;
  return { ok: false, error: "Please check the highlighted fields.", fields };
}
const makeRef = () => "CO-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
const isUnique = (e: unknown): boolean => {
  for (let x = e as { message?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x) if (/UNIQUE|one_patient_per_slot/i.test(String(x.message))) return true;
  return false;
};

const booking = z.object({
  doctor: z.string().max(60), startsAt: z.number().int(), mode: z.enum(["in-person", "video"]),
  name, phone, email, reason: z.string().trim().max(600, "Keep this under 600 characters.").default(""), website: z.string().max(0).optional(),
});
export async function bookAppointment(input: z.input<typeof booking>): Promise<Result<{ ref: string; startsAt: number }>> {
  const p = booking.safeParse(input);
  if (!p.success) return invalid(p.error);
  if (await tooMany("book", 8, 10 * MIN)) return { ok: false, error: BUSY };
  const d = doctorBySlug(p.data.doctor);
  if (!d) return { ok: false, error: "We could not find that doctor. Please choose again." };
  if (!isRealSlot(d, p.data.startsAt)) return { ok: false, error: "That time is no longer available. Please pick another." };
  const user = await currentUser();
  const ref = makeRef();
  try {
    await db.insert(appointments).values({ id: randomUUID(), ref, doctor: d.slug, line: d.dept, startsAt: p.data.startsAt, mode: p.data.mode, name: p.data.name, phone: p.data.phone, email: p.data.email, reason: p.data.reason, userId: user?.role === "patient" ? user.id : null });
  } catch (e) {
    if (isUnique(e)) return { ok: false, error: "Someone just took that time. Please pick another." };
    console.error("booking failed", e);
    return { ok: false, error: "We could not save your booking. Please try again, or call us." };
  }
  revalidatePath("/account"); revalidatePath("/staff");
  return { ok: true, ref, startsAt: p.data.startsAt };
}

const digits = (s: string) => s.replace(/\D/g, "").slice(-10);
export type Found = { ref: string; doctor: string; line: string; startsAt: number; mode: string; status: string };
export async function findBooking(input: { ref: string; phone: string }): Promise<Result<{ booking: Found }>> {
  if (await tooMany("find", 10, 10 * MIN)) return { ok: false, error: BUSY };
  const ref = String(input.ref).trim().toUpperCase().slice(0, 20);
  const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
  if (!a || digits(a.phone) !== digits(String(input.phone))) return { ok: false, error: "No booking matches that reference and phone number. Check both and try again." };
  return { ok: true, booking: { ref: a.ref, doctor: a.doctor, line: a.line, startsAt: a.startsAt, mode: a.mode, status: a.status } };
}

export async function cancelBooking(input: { ref: string; phone?: string }): Promise<Result> {
  if (await tooMany("cancel", 10, 10 * MIN)) return { ok: false, error: BUSY };
  const [a] = await db.select().from(appointments).where(eq(appointments.ref, String(input.ref).trim().toUpperCase()));
  const user = await currentUser();
  const allowed = a && ((user && a.userId === user.id) || (input.phone && digits(a.phone) === digits(input.phone)));
  if (!allowed) return { ok: false, error: "We could not find that booking under your details." };
  const done = await db.update(appointments).set({ status: "cancelled" })
    .where(and(eq(appointments.id, a.id), eq(appointments.status, "booked"), gt(appointments.startsAt, Date.now()))).returning({ id: appointments.id });
  if (!done.length) return { ok: false, error: "This visit can no longer be cancelled online. Please call us." };
  revalidatePath("/account"); revalidatePath("/staff");
  return { ok: true };
}

const message = z.object({ topic: z.string().trim().min(2).max(80), name, email, phone: z.union([phone, z.literal("")]).default(""), body: z.string().trim().min(10, "Tell us a little more, at least 10 characters.").max(2000, "Keep this under 2,000 characters."), website: z.string().optional() });
export async function sendMessage(input: z.input<typeof message>): Promise<Result> {
  const p = message.safeParse(input);
  if (!p.success) return invalid(p.error);
  if (p.data.website) return { ok: true }; // hidden field: only bots fill it in
  if (await tooMany("message", 5, 10 * MIN)) return { ok: false, error: BUSY };
  await db.insert(messages).values({ id: randomUUID(), topic: p.data.topic, name: p.data.name, email: p.data.email, phone: p.data.phone, body: p.data.body });
  revalidatePath("/staff");
  return { ok: true };
}

const signup = z.object({ name, email, phone, password });
export async function register(input: z.input<typeof signup>): Promise<Result> {
  const p = signup.safeParse(input);
  if (!p.success) return invalid(p.error);
  if (await tooMany("register", 5, 30 * MIN)) return { ok: false, error: BUSY };
  const id = randomUUID();
  try {
    await db.insert(users).values({ id, name: p.data.name, email: p.data.email, phone: p.data.phone, passHash: await hashPassword(p.data.password) });
  } catch (e) {
    if (isUnique(e)) return { ok: false, error: "There is already an account with that email. Sign in instead.", fields: { email: "Already registered." } };
    throw e;
  }
  await startSession(id);
  revalidatePath("/", "layout");
  return { ok: true };
}

// Compared against when the email is unknown, so both cases take the same time.
let decoy: Promise<string> | undefined;
export async function signIn(input: { email: string; password: string }): Promise<Result<{ role: string }>> {
  if (await tooMany("signin", 10, 15 * MIN)) return { ok: false, error: BUSY };
  const [u] = await db.select().from(users).where(eq(users.email, String(input.email).trim().toLowerCase()));
  const good = await verifyPassword(String(input.password).slice(0, 200), u?.passHash ?? (await (decoy ??= hashPassword(randomUUID()))));
  if (!u || !good) return { ok: false, error: "That email and password do not match. Check both and try again." };
  await startSession(u.id);
  revalidatePath("/", "layout");
  return { ok: true, role: u.role };
}
export async function signOut() {
  await endSession();
  revalidatePath("/", "layout");
}
