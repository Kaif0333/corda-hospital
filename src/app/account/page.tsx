import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { FindBooking, SignInOrUp, SignOutButton, VisitCard } from "@/components/account";
import { PageView } from "@/components/page-view";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your account", description: "Sign in to see or cancel your visits, or find a booking by reference.", robots: { index: false } };

export default async function Account({ searchParams }: PageProps<"/account">) {
  await connection();
  const { next } = await searchParams, user = await currentUser();
  // eslint-disable-next-line react-hooks/purity -- a server component: this runs once per request
  const now = Date.now();
  if (!user) return (
    <PageView><div className="wrap pb-28 pt-36 lg:pt-44">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-start"><div><h1 className="h1 max-w-[10ch]">Your visits, in one place.</h1><p className="lede mt-6 text-ink-2">See what is coming up, cancel if plans change, and book again without typing your details twice.</p></div><SignInOrUp next={typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/account"} /></div>
      <section className="mt-20 border-t border-rule pt-12"><h2 className="h2">Booked without an account?</h2><p className="mb-7 mt-3 text-ink-2">Find it with your reference and phone number.</p><FindBooking now={now} /></section>
    </div></PageView>
  );
  const all = await db.select({ ref: appointments.ref, doctor: appointments.doctor, line: appointments.line, startsAt: appointments.startsAt, mode: appointments.mode, status: appointments.status }).from(appointments).where(eq(appointments.userId, user.id)).orderBy(desc(appointments.startsAt)).limit(100);
  const soon = all.filter((v) => v.startsAt > now && v.status !== "cancelled").reverse(), past = all.filter((v) => !(v.startsAt > now && v.status !== "cancelled"));
  return (
    <PageView><div className="wrap pb-28 pt-36 lg:pt-44">
      <div className="flex flex-wrap items-end justify-between gap-6"><h1 className="h1">Hello, {user.name.split(" ")[0]}.</h1><div className="flex gap-2">{user.role === "staff" && <Link href="/staff" className="btn btn-sm">Staff desk</Link>}<SignOutButton /></div></div>
      <section className="mt-14"><h2 className="h2">Coming up</h2>{soon.length ? <ul className="mt-7 grid gap-4 lg:grid-cols-2">{soon.map((v) => <li key={v.ref}><VisitCard v={v} now={now} /></li>)}</ul> : <div className="mt-7 rounded-[var(--radius-card)] bg-paper p-8 sm:p-10"><p className="h3 display">Nothing booked, which we hope is good news.</p><p className="mt-3 text-ink-2">When you need us, your details are ready.</p><Link href="/book" className="btn mt-6">Book a visit</Link></div>}</section>
      {past.length > 0 && <section className="mt-16"><h2 className="h2">Earlier</h2><ul className="mt-7 grid gap-4 lg:grid-cols-2">{past.map((v) => <li key={v.ref}><VisitCard v={v} now={now} /></li>)}</ul></section>}
      <section className="mt-16 border-t border-rule pt-12"><h2 className="h2">Find another booking</h2><p className="mb-7 mt-3 text-ink-2">For one you made before you had an account, or for someone else.</p><FindBooking now={now} /></section>
    </div></PageView>
  );
}
