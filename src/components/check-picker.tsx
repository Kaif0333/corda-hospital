"use client";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { packages } from "@/lib/content";
import NumberTicker from "./number-ticker";

const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
/** Slide to your age and the right check opens. */
export function CheckPicker() {
  const [age, setAge] = useState(42), [family, setFamily] = useState(false), [pick, setPick] = useState<number | null>(null);
  const suggested = age > 55 || (family && age >= 35) ? 2 : age >= 35 || family ? 1 : 0;
  const open = pick ?? suggested;
  return (
    <div>
      <div className="grid items-end gap-x-14 gap-y-8 lg:grid-cols-[auto_1fr_auto]">
        <p className="display flex items-baseline gap-4"><span className="h3">I am</span><output htmlFor="age" className="inline-block min-w-[2ch] text-[clamp(6rem,14vw,11rem)] leading-[0.8] tabular-nums" style={{ fontStretch: `${75 + ((age - 18) / 72) * 50}%` }}>{age}</output></p>
        <div>
          <label htmlFor="age" className="font-semibold">Slide to your age</label>
          <input id="age" type="range" min={18} max={90} value={age} onChange={(e) => { setAge(+e.target.value); setPick(null); }} className="range mt-3 w-full" style={{ "--v": `${((age - 18) / 72) * 100}%` } as React.CSSProperties} />
        </div>
        <label className="flex min-h-12 max-w-64 cursor-pointer items-center gap-3"><input type="checkbox" checked={family} onChange={(e) => { setFamily(e.target.checked); setPick(null); }} className="size-6 shrink-0" />A parent or sibling had heart disease, diabetes or cancer</label>
      </div>
      <div className="mt-14 flex flex-col gap-2 lg:h-[36rem] lg:flex-row">
        {packages.map((x, i) => {
          const on = i === open;
          return (
            <article key={x.slug} className={`relative min-w-0 overflow-hidden rounded-[var(--radius-card)] transition-[flex-grow,background-color,color] duration-700 ease-[var(--ease-out-expo)] lg:basis-0 ${on ? "on-dark bg-theatre text-white lg:grow-[3.4]" : "bg-sage lg:grow"}`}>
              <h2><button type="button" aria-expanded={on} onClick={() => setPick(i)} className="flex w-full items-start justify-between gap-3 p-7 text-left lg:p-8"><span className="display text-[clamp(1.8rem,2.8vw,2.9rem)]">{x.name}</span>{i === suggested && <span className={`mt-1 shrink-0 rounded-[4px] px-3 py-1 text-[0.95rem] font-semibold leading-normal tracking-normal [font-family:var(--font-sans)] ${on ? "bg-white text-ink" : "bg-theatre text-white"}`}>For you</span>}</button></h2>
              <AnimatePresence initial={false} mode="popLayout">
                {on ? (
                  <motion.div key="on" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="grid gap-8 px-7 pb-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:grid-cols-2 lg:items-end lg:px-8">
                    <div><p className="text-mist">{x.for}</p><p className="display mt-6 text-[clamp(3.2rem,5.4vw,5.2rem)] tabular-nums"><NumberTicker value={x.price} format={rupees} /></p><p className="mt-2 text-mist">{x.time}</p><Link href={`/contact?topic=${encodeURIComponent(`Health check: ${x.name}`)}`} className="btn btn-paper mt-7">Request this check</Link></div>
                    <ul>{x.includes.map((t) => <li key={t} className="flex gap-3 border-t border-white/20 py-3"><Check className="mt-0.5 size-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />{t}</li>)}</ul>
                  </motion.div>
                ) : (
                  <motion.p key="off" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.05 } }} className="display px-7 pb-7 text-2xl tabular-nums lg:absolute lg:bottom-0 lg:px-8">{rupees(x.price)}</motion.p>
                )}
              </AnimatePresence>
            </article>
          );
        })}
      </div>
    </div>
  );
}
