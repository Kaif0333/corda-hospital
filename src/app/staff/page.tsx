import { and, asc, desc, gte, lt } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/account";
import { PageView } from "@/components/page-view";
import { MessageRow, VisitRow, WaitControl } from "@/components/staff-desk";
import { db } from "@/db";
import { appointments, erStatus, messages } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { addDays, fmtDay, istDayStart } from "@/lib/time";

export const metadata: Metadata = { title: "Staff desk", robots: { index: false, follow: false } };
const views = { today: "Today", week: "Next 7 days", all: "Next 3 weeks", past: "Last 30 days" } as const;

export default async function Staff({ searchParams }: PageProps<"/staff">) {
  const me = await requireStaff();
  const v = (await searchParams).view, view = typeof v === "string" && v in views ? (v as keyof typeof views) : "today";
  // eslint-disable-next-line react-hooks/purity -- a server component: this runs once per request
  const today = istDayStart(Date.now());
  const [from, to] = { today: [today, addDays(today, 1)], week: [today, addDays(today, 7)], all: [today, addDays(today, 22)], past: [addDays(today, -30), today] }[view];
  const [visits, inbox, [wait]] = await Promise.all([
    db.select().from(appointments).where(and(gte(appointments.startsAt, from), lt(appointments.startsAt, to))).orderBy(view === "past" ? desc(appointments.startsAt) : asc(appointments.startsAt)).limit(300),
    db.select().from(messages).orderBy(asc(messages.handled), desc(messages.createdAt)).limit(50),
    db.select().from(erStatus).limit(1),
  ]);
  const live = visits.filter((a) => a.status !== "cancelled").length;
  return (
    <PageView><div className="wrap pb-28 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="h2">Staff desk</h1><p className="mt-2 text-ink-2">{fmtDay(today)}. Signed in as {me.name}.</p></div><SignOutButton /></div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <section className="min-w-0 rounded-[var(--radius-card)] bg-paper p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="h3">{live === 1 ? "1 visit" : `${live} visits`}</h2><nav aria-label="Dates" className="flex flex-wrap gap-2">{Object.entries(views).map(([k, t]) => <Link key={k} href={`/staff?view=${k}`} scroll={false} aria-current={k === view ? "page" : undefined} className="chip">{t}</Link>)}</nav></div>
          {visits.length ? <ul className="mt-5">{visits.map((a) => <VisitRow key={a.id} a={a} />)}</ul> : <p className="border-t border-rule py-14 text-center text-ink-2 mt-5">No visits in this period.</p>}
        </section>
        <div className="grid content-start gap-8"><WaitControl key={wait?.updatedAt} minutes={wait?.waitMinutes ?? 0} updatedAt={wait?.updatedAt ?? today} />
          <section className="rounded-[var(--radius-card)] bg-paper p-6"><h2 className="h3">Messages</h2>{inbox.length ? <ul className="mt-4">{inbox.map((m) => <MessageRow key={m.id} m={m} />)}</ul> : <p className="mt-4 text-ink-2">The inbox is empty.</p>}</section></div>
      </div>
    </div></PageView>
  );
}
