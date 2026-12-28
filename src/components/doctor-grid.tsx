"use client";
import { Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { departments } from "@/lib/departments";
import { doctors } from "@/lib/doctors";
import { DoctorCard } from "./doctor-card";

const languages = [...new Set(doctors.flatMap((d) => d.languages))].sort();
export function DoctorGrid({ free }: { free: Record<string, number | null> }) {
  const [dept, setDept] = useState(""), [q, setQ] = useState(""), [lang, setLang] = useState("");
  const shown = useMemo(() => doctors.filter((d) => (!dept || d.dept === dept) && (!lang || d.languages.includes(lang)) && q.toLowerCase().split(/\s+/).every((w) => [d.name, d.role, ...d.focus].join(" ").toLowerCase().includes(w))), [dept, q, lang]);
  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-96"><span className="sr-only">Search by name or condition</span><Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-2" aria-hidden="true" /><input className="field !pl-12" placeholder="Name or condition" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="block lg:w-56"><span className="sr-only">Language</span><select className="field" value={lang} onChange={(e) => setLang(e.target.value)}><option value="">Any language</option>{languages.map((l) => <option key={l}>{l}</option>)}</select></label>
        <p aria-live="polite" className="text-ink-2 lg:ml-auto">{shown.length === 1 ? "1 doctor" : `${shown.length} doctors`}</p>
      </div>
      <div role="group" aria-label="Department" className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={!dept} onClick={() => setDept("")}>Everyone</button>
        {departments.map((d) => <button key={d.slug} type="button" className="chip" aria-pressed={dept === d.slug} onClick={() => setDept(dept === d.slug ? "" : d.slug)}>{d.short}</button>)}
      </div>
      <ul className="mt-12 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((d) => <motion.li key={d.slug} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}><DoctorCard d={d} next={free[d.slug]} morph sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 24vw" /></motion.li>)}
        </AnimatePresence>
      </ul>
      {!shown.length && <div className="py-20"><p className="h3 display">Nobody matches all of that.</p><button type="button" className="btn mt-6" onClick={() => { setDept(""); setQ(""); setLang(""); }}>Clear the filters</button></div>}
    </>
  );
}
