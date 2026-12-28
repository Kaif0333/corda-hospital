"use client";
import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { sendMessage } from "@/app/actions/public";
import { Area, Field } from "./field";

const topics = ["A question", "Health check", "Insurance and bills", "Medical records", "Feedback or complaint", "Careers"];
export function ContactForm({ topic: given, me }: { topic?: string; me: { name: string; email: string; phone: string } | null }) {
  const start = Math.max(0, topics.findIndex((t) => given?.startsWith(t)));
  const [i, setI] = useState(start), [form, setForm] = useState({ name: me?.name ?? "", email: me?.email ?? "", phone: me?.phone ?? "", body: "", website: "" });
  const [fail, setFail] = useState<{ error?: string; fields?: Record<string, string> }>({}), [sent, setSent] = useState(false), [busy, go] = useTransition();
  const topic = i === start && given ? given : topics[i];
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setForm({ ...form, [k]: e.target.value }); if (fail.fields?.[k]) setFail({ ...fail, fields: { ...fail.fields, [k]: "" } }); };
  const send = (e: React.FormEvent) => { e.preventDefault(); go(async () => { try { const r = await sendMessage({ topic, ...form }); if (r.ok) setSent(true); else setFail(r); } catch { setFail({ error: "Your message did not go through. Check your connection and try again." }); } }); };
  if (sent) return (
    <div role="status" className="on-dark flex min-h-[34rem] flex-col justify-end rounded-[var(--radius-card)] bg-theatre p-8 text-white sm:p-10">
      <svg viewBox="0 0 400 120" className="mb-auto w-full text-mist" fill="none" aria-hidden="true"><motion.path d="M0 78h130c10 0 12-10 20-10s10 10 20 10h14l7 8 12-66 14 86 9-28h16c12 0 14-16 28-16s16 16 28 16h102" stroke="currentColor" strokeWidth="2.500" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }} /></svg>
      <h2 className="h2">We have your message.</h2><p className="mt-4 text-lg text-mist">We will reply to {form.email}, usually within one working day.</p><button type="button" className="btn btn-paper mt-7 self-start" onClick={() => { setSent(false); setFail({}); setForm({ ...form, body: "" }); }}>Send another</button>
    </div>
  );
  return (
    <form method="post" onSubmit={send} noValidate className="self-start rounded-[var(--radius-card)] bg-paper p-6 sm:p-9">
      <fieldset><legend className="mb-3 font-semibold">What is it about?</legend><div className="flex flex-wrap gap-2">{topics.map((t, n) => <button key={t} type="button" aria-pressed={n === i} onClick={() => setI(n)} className="chip">{t}</button>)}</div>{topic !== topics[i] && <p className="mt-3">About: <strong>{topic}</strong></p>}</fieldset>
      {fail.error && <p role="alert" className="mt-6 rounded-[6px] bg-emergency px-5 py-4 font-medium text-white">{fail.error}</p>}
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="name" autoComplete="name" value={form.name} onChange={set("name")} error={fail.fields?.name} className="sm:col-span-2" />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={fail.fields?.email} />
        <Field label="Phone (optional)" name="tel" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} error={fail.fields?.phone} />
        <Area label="Your message" name="body" value={form.body} onChange={set("body")} error={fail.fields?.body} maxLength={2000} className="sm:col-span-2" hint="Please do not send urgent medical questions here." />
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set("website")} className="absolute -left-[9999px]" />
      </div>
      <button type="submit" disabled={busy} className="btn mt-7 w-full sm:w-auto">{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
