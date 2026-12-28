"use client";
import { Minus, Plus } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { setHandled, setStatus, setWait } from "@/app/actions/staff";
import type { Appointment, Message } from "@/db/schema";
import { departmentBySlug } from "@/lib/departments";
import { doctorBySlug } from "@/lib/doctors";
import { fmtTime, fmtWhen } from "@/lib/time";

const FAILED = "That did not save. Please try again.";
export function WaitControl({ minutes, updatedAt }: { minutes: number; updatedAt: number }) {
  const [v, setV] = useState(minutes), [busy, go] = useTransition();
  const save = () => go(async () => { try { const r = await setWait(v); if (r.ok) toast("Emergency wait updated."); else toast.error(r.error); } catch { toast.error(FAILED); } });
  return (
    <section className="on-dark rounded-[var(--radius-card)] bg-emergency p-6 text-white"><h2 className="h3">Emergency wait</h2>
      <div className="mt-4 flex items-center gap-3"><button type="button" aria-label="5 minutes less" onClick={() => setV(Math.max(0, v - 5))} className="grid size-12 place-items-center rounded-full bg-white text-ink"><Minus className="size-5" aria-hidden="true" /></button><label className="flex-1 text-center"><span className="sr-only">Wait in minutes</span><input inputMode="numeric" value={v} onChange={(e) => setV(Math.min(600, Number(e.target.value.replace(/\D/g, "")) || 0))} className="display w-full bg-transparent text-center text-6xl tabular-nums" /></label><button type="button" aria-label="5 minutes more" onClick={() => setV(Math.min(600, v + 5))} className="grid size-12 place-items-center rounded-full bg-white text-ink"><Plus className="size-5" aria-hidden="true" /></button></div>
      <button type="button" disabled={busy || v === minutes} onClick={save} className="btn btn-paper btn-sm mt-4 w-full">{busy ? "Saving…" : "Show this on the site"}</button><p className="mt-3 text-[0.95rem]">Last changed at {fmtTime(updatedAt)}.</p></section>
  );
}

const steps: { to: Appointment["status"]; label: string; from: Appointment["status"][] }[] = [{ to: "arrived", label: "Check in", from: ["booked"] }, { to: "done", label: "Complete", from: ["arrived"] }, { to: "cancelled", label: "Cancel", from: ["booked"] }, { to: "booked", label: "Reopen", from: ["cancelled", "arrived", "done"] }];
const names = { booked: "Booked", arrived: "Checked in", done: "Completed", cancelled: "Cancelled" };
export function VisitRow({ a }: { a: Appointment }) {
  const l = departmentBySlug(a.line)!, [status, show] = useOptimistic(a.status), [busy, go] = useTransition();
  const move = (to: Appointment["status"]) => go(async () => { show(to); try { const r = await setStatus(a.id, to); if (!r.ok) toast.error(r.error); } catch { toast.error(FAILED); } });
  return (
    <li className={`grid gap-x-5 gap-y-2 border-t border-rule py-4 sm:grid-cols-[7.5rem_9rem_1fr_auto] sm:items-center ${status === "cancelled" ? "text-ink-2" : ""}`}>
      <span className="justify-self-start rounded-[4px] bg-sage px-2.5 py-1 font-medium text-ink">{l.short}</span>
      <span className="font-semibold tabular-nums">{fmtWhen(a.startsAt)}</span>
      <span className="min-w-0"><span className="font-semibold">{a.name}</span>, {a.mode === "video" ? "video" : "in person"}, with {doctorBySlug(a.doctor)?.name ?? a.doctor}<span className="block break-words text-[0.98rem] text-ink-2">{a.ref}, <a href={`tel:${a.phone}`} className="underline">{a.phone}</a>. {names[status]}.{a.reason && ` “${a.reason}”`}</span></span>
      <span className="flex gap-2">{steps.filter((s) => s.from.includes(status)).map((s) => <button key={s.to} type="button" disabled={busy} onClick={() => move(s.to)} className={`btn btn-sm ${s.to === "arrived" || s.to === "done" ? "" : "btn-line"}`}>{s.label}</button>)}</span>
    </li>
  );
}
export function MessageRow({ m }: { m: Message }) {
  const [handled, show] = useOptimistic(m.handled), [, go] = useTransition();
  return (
    <li className={`border-t border-rule py-4 ${handled ? "text-ink-2" : ""}`}><p className="font-semibold">{m.topic}</p><p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p><p className="mt-2 text-[0.98rem] text-ink-2">{m.name}, <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && `, ${m.phone}`}. {fmtWhen(m.createdAt)}</p>
      <button type="button" className="btn btn-sm btn-line mt-3" onClick={() => go(async () => { show(!handled); try { await setHandled(m.id, !handled); } catch { toast.error(FAILED); } })}>{handled ? "Mark as open" : "Mark as handled"}</button></li>
  );
}
