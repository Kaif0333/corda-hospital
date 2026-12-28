"use client";
import { ArrowLeft, CalendarPlus, Check, MapPin, Video } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { bookAppointment } from "@/app/actions/public";
import { departmentBySlug, departments, type Department } from "@/lib/departments";
import { doctorBySlug, doctors, type Doctor } from "@/lib/doctors";
import { site } from "@/lib/site";
import type { DaySlots } from "@/lib/slots";
import { fmtDay, fmtShort, fmtTime } from "@/lib/time";
import { Area, Field } from "./field";

type Me = { name: string; email: string; phone: string } | null;
const STEPS = ["Department", "Doctor", "Time", "You"];

function calendarFile(ref: string, d: Doctor, l: Department, at: number, video: boolean) {
  const z = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
  return URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Corda Hospital//Booking//EN", "BEGIN:VEVENT", `UID:${ref}@corda`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(at)}`, `DTEND:${z(at + 1_800_000)}`, `SUMMARY:${esc(`${d.name} at Corda`)}`, `LOCATION:${esc(video ? "Video visit" : `${site.address.join(", ")}. Floor ${l.floor}, room ${l.room}`)}`, `DESCRIPTION:${esc(`Booking ${ref}. Please arrive ten minutes early.`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }));
}

export function Booking({ start, me }: { start: { department?: string; doctor?: string; at?: number }; me: Me }) {
  const first = start.doctor ? doctorBySlug(start.doctor) : undefined;
  const [dept, setDept] = useState<Department | undefined>(departmentBySlug(first?.dept ?? start.department ?? ""));
  const [doctor, setDoctor] = useState<Doctor | undefined>(first);
  const [at, setAt] = useState<number | undefined>(first ? start.at : undefined);
  const [mode, setMode] = useState<"in-person" | "video">("in-person");
  const [step, setStep] = useState(first ? (start.at ? 3 : 2) : dept ? 1 : 0);
  const [days, setDays] = useState<DaySlots[] | null | "error">(null);
  const [day, setDay] = useState<number>();
  const [form, setForm] = useState({ name: me?.name ?? "", phone: me?.phone ?? "", email: me?.email ?? "", reason: "", website: "" });
  const [fail, setFail] = useState<{ error?: string; fields?: Record<string, string> }>({});
  const [done, setDone] = useState<{ ref: string; at: number } | null>(null);
  const [busy, go] = useTransition();
  const top = useRef<HTMLDivElement>(null);

  const load = useCallback(async (slug: string) => {
    setDays(null);
    try {
      const r = await fetch(`/api/slots?doctor=${slug}`); if (!r.ok) throw 0;
      const list: DaySlots[] = await r.json(); setDays(list);
      setDay((v) => (list.some((x) => x.day === v) ? v : list.find((x) => x.slots.some((s) => s.free))?.day));
    } catch { setDays("error"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the chosen doctor's times
  useEffect(() => { if (doctor) void load(doctor.slug); }, [doctor, load]);

  const move = (n: number) => { setStep(n); setFail({}); requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: "smooth" }); }); };
  const can = [true, !!dept, !!doctor, !!(doctor && at)];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    go(async () => {
      try {
        const r = await bookAppointment({ doctor: doctor!.slug, startsAt: at!, mode, ...form });
        if (r.ok) { setDone({ ref: r.ref, at: r.startsAt }); scrollTo({ top: 0 }); }
        else { setFail(r); if (!r.fields && /time/i.test(r.error)) { setAt(undefined); setStep(2); void load(doctor!.slug); } }
      } catch { setFail({ error: "We could not reach the booking desk. Check your connection and try again." }); }
    });
  };
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setForm({ ...form, [k]: e.target.value }); if (fail.fields?.[k]) setFail({ ...fail, fields: { ...fail.fields, [k]: "" } }); };

  if (done && doctor && dept) return (
    <div className="on-dark relative isolate flex min-h-svh items-end overflow-hidden bg-night text-white">
      <Image src={doctor.photo} alt="" fill sizes="(max-aspect-ratio: 1/1) 100vw, 60vw" className="slow-zoom -z-10 object-cover object-[50%_18%] lg:!left-[42%] lg:!w-[58%]" /><div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/80 to-night/10 lg:bg-gradient-to-r lg:from-42% lg:via-night/55 lg:via-62% lg:to-transparent" />
      <div role="status" className="wrap pb-16 pt-72 lg:py-28">
        <h1 className="h1 arrive max-w-[9ch]">You are booked.</h1>
        <p className="lede mt-6 max-w-[33rem]">{doctor.name}, {fmtDay(done.at)} at {fmtTime(done.at)}. {mode === "video" ? "It is a video visit: we will call the number you gave us with the link." : `Arrive ten minutes early and come to floor ${dept.floor}, room ${dept.room}.`}</p>
        <p className="mt-7 text-lg">Your reference is <strong className="display ml-1 text-3xl tracking-normal">{done.ref}</strong></p>
        <p className="mt-1 max-w-[33rem] text-mist">Write it down. With your phone number, it lets you find or cancel this visit.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn btn-paper" onClick={() => { const a = document.createElement("a"); a.href = calendarFile(done.ref, doctor, dept, done.at, mode === "video"); a.download = `corda-${done.ref}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }}><CalendarPlus className="size-5" aria-hidden="true" />Add to calendar</button>
          <Link href="/account" className="btn btn-line">Manage bookings</Link>
        </div>
      </div>
    </div>
  );

  const current = Array.isArray(days) ? days.find((x) => x.day === day) : undefined;
  return (
    <div className="wrap pb-28 pt-32 lg:pt-40">
      <h1 className="h1">Book a visit</h1>
      <ol className="mt-10 grid grid-cols-4 gap-1.5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className="relative">
            <span className="block h-1 bg-rule" />
            <span className="absolute inset-x-0 top-0 block h-1 origin-left bg-theatre transition-transform duration-700 ease-[var(--ease-out-expo)]" style={{ transform: `scaleX(${i < step ? 1 : i === step ? 0.5 : 0})` }} />
            <button type="button" disabled={!can[i] || i === step} onClick={() => move(i)} className={`mt-2 flex min-h-11 items-center gap-1.5 text-left ${i === step ? "font-bold" : i < step ? "font-medium underline decoration-2 underline-offset-4" : "text-ink-2"}`}>{i < step && <Check className="size-4 shrink-0" aria-hidden="true" />}<span className={i === step ? "" : "max-sm:sr-only"}>{s}</span></button>
          </li>
        ))}
      </ol>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div ref={top} tabIndex={-1} className="min-w-0 scroll-mt-28 outline-none">
          {fail.error && <p role="alert" className="mb-6 rounded-[6px] bg-emergency px-5 py-4 font-medium text-white">{fail.error}</p>}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              {step === 0 && (<>
                <h2 className="h3">What needs looking at?</h2>
                <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
                  {departments.map((d) => <li key={d.slug}><button type="button" onClick={() => { setDept(d); if (doctor?.dept !== d.slug) { setDoctor(undefined); setAt(undefined); } move(1); }} className="draws group block w-full text-left"><span className="relative block aspect-square overflow-hidden rounded-[var(--radius-card)] bg-sage transition-colors duration-300 group-hover:bg-mist"><Image src={d.organ} alt="" fill sizes="(max-width: 768px) 46vw, 230px" className="zoom object-contain p-[9%]" /></span><span className="display mt-3 block text-[1.35rem] leading-[1.05]">{d.name}</span></button></li>)}
                </ul>
                <p className="mt-6">Not sure? <Link href="/#finder" className="link">Tell us where it hurts</Link>.</p>
              </>)}
              {step === 1 && dept && (<>
                <h2 className="h3">Who would you like to see?</h2>
                <ul className="mt-6">
                  {doctors.filter((d) => d.dept === dept.slug).map((d) => <li key={d.slug} className="border-t border-rule last:border-b"><button type="button" onClick={() => { setDoctor(d); if (doctor !== d) setAt(undefined); move(2); }} className="draws group flex w-full items-center gap-6 py-5 text-left"><span className="block h-44 w-36 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-sage"><Image src={d.photo} alt="" width={300} height={400} sizes="150px" className="zoom size-full object-cover object-top" /></span><span><span className="display stretch block text-[clamp(1.5rem,2.6vw,2.2rem)]">{d.name}</span><span className="mt-1 block">{d.role}</span><span className="mt-2 block text-ink-2">{d.focus.join(", ")}</span><span className="mt-2 block font-semibold">₹{d.fee.toLocaleString("en-IN")}</span></span></button></li>)}
                </ul>
              </>)}
              {step === 2 && doctor && (<>
                <h2 className="h3">When suits you?</h2>
                <div role="group" aria-label="Type of visit" className="mt-6 flex flex-wrap gap-2">
                  <button type="button" className="chip" aria-pressed={mode === "in-person"} onClick={() => setMode("in-person")}><MapPin className="size-4" aria-hidden="true" />In person</button>
                  <button type="button" className="chip" aria-pressed={mode === "video"} onClick={() => setMode("video")}><Video className="size-4" aria-hidden="true" />Video</button>
                </div>
                {days === null ? <div className="mt-6 grid gap-3" role="status"><span className="sr-only">Loading times</span>{[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-[6px] bg-rule" />)}</div>
                  : days === "error" ? <div className="mt-6"><p>We could not load the times.</p><button type="button" className="btn btn-sm mt-3" onClick={() => load(doctor.slug)}>Try again</button></div>
                  : (<>
                    <ul className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-3">
                      {days.map((x) => { const n = x.slots.filter((s) => s.free).length, [wd, ...rest] = fmtShort(x.day).split(", "); return <li key={x.day}><button type="button" disabled={!n} aria-pressed={day === x.day} onClick={() => setDay(x.day)} className="w-[5.6rem] rounded-[6px] bg-paper px-2 py-3 text-center shadow-[inset_0_0_0_1.5px_var(--color-rule)] transition-colors duration-300 hover:bg-sage disabled:opacity-45 aria-pressed:bg-theatre aria-pressed:text-white aria-pressed:shadow-none"><span className="block">{wd}</span><span className="display mt-0.5 block text-lg tracking-normal">{rest.join(" ")}</span><span className="mt-0.5 block text-[0.9rem]">{n ? `${n} free` : "Full"}</span></button></li>; })}
                    </ul>
                    {current ? <><h3 className="mt-5 font-semibold">{fmtDay(current.day)}</h3><ul className="mt-3 flex flex-wrap gap-2">{current.slots.map((s) => <li key={s.at}><button type="button" disabled={!s.free} aria-pressed={at === s.at} onClick={() => { setAt(s.at); move(3); }} className="chip min-w-[6.4rem] justify-center font-semibold tabular-nums hover:!bg-theatre hover:!text-white disabled:pointer-events-none disabled:line-through disabled:opacity-45">{fmtTime(s.at)}</button></li>)}</ul></> : <p className="mt-6">Every slot in the next three weeks is taken. <a className="link" href={site.phone.href}>Call us</a> and we will look for a gap.</p>}
                  </>)}
              </>)}
              {step === 3 && doctor && at && (
                <form method="post" onSubmit={submit} noValidate>
                  <h2 className="h3">Who is coming?</h2>
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" name="name" autoComplete="name" value={form.name} onChange={set("name")} error={fail.fields?.name} className="sm:col-span-2" />
                    <Field label="Phone" name="tel" type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set("phone")} error={fail.fields?.phone} hint="You will need this number to find your booking later." />
                    <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={fail.fields?.email} />
                    <Area label="What would you like help with? (optional)" name="reason" value={form.reason} onChange={set("reason")} error={fail.fields?.reason} maxLength={600} className="sm:col-span-2" hint="Only your care team reads this." />
                    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set("website")} className="absolute -left-[9999px]" />
                  </div>
                  <button type="submit" disabled={busy} className="btn mt-8 w-full sm:w-auto">{busy ? "Booking your visit…" : "Confirm booking"}</button>
                  <p className="mt-4 text-[0.98rem] text-ink-2">You pay at the hospital. By booking you agree to our <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy notice</Link>.</p>
                </form>
              )}
            </motion.div>
          </AnimatePresence>
          {step > 0 && <button type="button" onClick={() => move(step - 1)} className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold"><ArrowLeft className="size-5" aria-hidden="true" />Back</button>}
        </div>
        <aside aria-label="Your visit so far" className="h-fit overflow-hidden rounded-[var(--radius-card)] bg-sage lg:sticky lg:top-28">
          {(doctor || dept) && <div key={doctor?.slug ?? dept!.slug} className="relative aspect-[4/3] overflow-hidden max-lg:hidden"><Image src={doctor?.photo ?? dept!.photo} alt="" fill sizes="340px" className="slow-zoom object-cover object-[50%_22%]" /></div>}
          <dl className="px-6 py-3">
            {([["Department", dept?.name], ["Doctor", doctor?.name], ["When", at ? `${fmtShort(at)}, ${fmtTime(at)}` : undefined], ["Where", dept && at ? (mode === "video" ? "Video call" : `Floor ${dept.floor}, room ${dept.room}`) : undefined], ["Fee", doctor ? `₹${doctor.fee.toLocaleString("en-IN")}` : undefined]] as const).map(([k, v]) => <div key={k} className="border-t border-ink/12 py-3 first:border-0"><dt className="text-[0.98rem] text-ink-2">{k}</dt><dd className={v ? "text-lg font-semibold" : "text-ink-2"}>{v ?? "Not chosen yet"}</dd></div>)}
          </dl>
        </aside>
      </div>
    </div>
  );
}
