"use client";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cancelBooking, findBooking, register, signIn, signOut, type Found } from "@/app/actions/public";
import { departmentBySlug } from "@/lib/departments";
import { doctorBySlug } from "@/lib/doctors";
import { fmtDay, fmtTime } from "@/lib/time";
import { Field } from "./field";

type Fail = { error?: string; fields?: Record<string, string> };
const OFFLINE = "We could not reach the server. Check your connection and try again.";
const words: Record<string, string> = { booked: "Booked", arrived: "Checked in", done: "Completed", cancelled: "Cancelled" };

export function VisitCard({ v, phone, now, onCancelled }: { v: Found; phone?: string; now: number; onCancelled?: () => void }) {
  const l = departmentBySlug(v.line)!, d = doctorBySlug(v.doctor);
  const [asking, setAsking] = useState(false), [busy, go] = useTransition();
  const open = v.status === "booked" && v.startsAt > now;
  const cancel = () => go(async () => { try { const r = await cancelBooking({ ref: v.ref, phone }); if (r.ok) { toast("Your visit is cancelled."); setAsking(false); onCancelled?.(); } else toast.error(r.error); } catch { toast.error(OFFLINE); } });
  return (
    <article className={`h-full rounded-[var(--radius-card)] p-6 sm:p-7 ${open ? "on-dark bg-theatre text-white" : "bg-paper"}`}>
      <div className="flex items-start gap-5"><Image src={d?.photo ?? l.photo} alt="" width={160} height={213} sizes="80px" className="h-24 w-[4.6rem] shrink-0 rounded-[4px] object-cover object-top" /><div className="min-w-0 flex-1"><h3 className="h3">{fmtDay(v.startsAt)}, {fmtTime(v.startsAt)}</h3><p className="mt-2">{d?.name ?? "Your doctor"}, {l.name}. {v.mode === "video" ? "Video visit" : `Floor ${l.floor}, room ${l.room}`}.</p><p className="mt-1">Reference <strong>{v.ref}</strong>. {words[v.status]}.</p></div></div>
      {open && <div className="mt-5 flex flex-wrap items-center gap-2.5">{asking ? <><p className="mr-2 font-semibold">Cancel this visit?</p><button type="button" disabled={busy} onClick={cancel} className="btn btn-sm btn-paper">{busy ? "Cancelling…" : "Yes, cancel it"}</button><button type="button" onClick={() => setAsking(false)} className="btn btn-sm btn-line">Keep it</button></> : <button type="button" onClick={() => setAsking(true)} className="btn btn-sm btn-line">Cancel visit</button>}</div>}
    </article>
  );
}

export function FindBooking({ now }: { now: number }) {
  const [ref, setRef] = useState(""), [phone, setPhone] = useState(""), [found, setFound] = useState<Found | null>(null), [error, setError] = useState(""), [busy, go] = useTransition();
  const look = () => go(async () => { try { const r = await findBooking({ ref, phone }); if (r.ok) { setFound(r.booking); setError(""); } else { setFound(null); setError(r.error); } } catch { setError(OFFLINE); } });
  return (
    <div>
      <form method="post" onSubmit={(e) => { e.preventDefault(); look(); }} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Booking reference" placeholder="CO-ABC123" autoCapitalize="characters" autoComplete="off" value={ref} onChange={(e) => setRef(e.target.value)} required /><Field label="Phone used to book" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required /><button type="submit" disabled={busy} className="btn">{busy ? "Looking…" : "Find it"}</button>
      </form>
      <div aria-live="polite" className="mt-5">{error && <p className="font-medium text-[#b80d24]">{error}</p>}{found && <VisitCard v={found} phone={phone} now={now} onCancelled={look} />}</div>
    </div>
  );
}

export function SignInOrUp({ next }: { next: string }) {
  const [tab, setTab] = useState<"in" | "up">("in"), [f, setF] = useState({ name: "", email: "", phone: "", password: "" }), [fail, setFail] = useState<Fail>({}), [busy, go] = useTransition();
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); if (fail.fields?.[k]) setFail({ ...fail, fields: { ...fail.fields, [k]: "" } }); };
  const submit = (e: React.FormEvent) => { e.preventDefault(); go(async () => { try { const r = tab === "in" ? await signIn(f) : await register(f); if (!r.ok) return setFail(r); const staff = "role" in r && r.role === "staff"; router.push(staff ? "/staff" : next); router.refresh(); } catch { setFail({ error: OFFLINE }); } }); };
  return (
    <form method="post" onSubmit={submit} noValidate className="rounded-[var(--radius-card)] bg-paper p-6 sm:p-9">
      <div role="group" aria-label="Sign in or create an account" className="relative grid grid-cols-2 rounded-[8px] bg-floor p-1.5">
        {(["in", "up"] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setFail({}); }} className={`relative z-10 min-h-12 rounded-[6px] font-semibold transition-colors duration-300 ${tab === t ? "text-white" : ""}`}>{tab === t && <motion.span layoutId="tab" className="absolute inset-0 -z-10 rounded-[6px] bg-theatre" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}{t === "in" ? "Sign in" : "Create account"}</button>)}
      </div>
      {fail.error && <p role="alert" className="mt-6 rounded-[6px] bg-emergency px-5 py-4 font-medium text-white">{fail.error}</p>}
      <div className="mt-7 grid gap-5">
        <AnimatePresence initial={false}>{tab === "up" && <motion.div key="extra" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="-mx-1 grid gap-5 overflow-hidden px-1"><Field label="Full name" name="name" autoComplete="name" value={f.name} onChange={set("name")} error={fail.fields?.name} /><Field label="Phone" name="tel" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} error={fail.fields?.phone} /></motion.div>}</AnimatePresence>
        <Field label="Email" name="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} error={fail.fields?.email} />
        <Field label="Password" name="password" type="password" autoComplete={tab === "in" ? "current-password" : "new-password"} value={f.password} onChange={set("password")} error={fail.fields?.password} hint={tab === "up" ? "At least 10 characters." : undefined} />
      </div>
      <button type="submit" disabled={busy} className="btn mt-7 w-full">{busy ? "One moment…" : tab === "in" ? "Sign in" : "Create my account"}</button>
    </form>
  );
}

export function SignOutButton() {
  const [busy, go] = useTransition(), router = useRouter();
  return <button type="button" disabled={busy} className="btn btn-sm btn-line" onClick={() => go(async () => { await signOut(); router.push("/account"); router.refresh(); })}>{busy ? "Signing out…" : "Sign out"}</button>;
}
