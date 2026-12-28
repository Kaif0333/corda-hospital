"use client";
import { Phone, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { regions, type Region, type Symptom } from "@/lib/content";
import { departmentBySlug } from "@/lib/departments";
import { site } from "@/lib/site";
import { useStill } from "../use-still";

const Figure = dynamic(() => import("../three/figure"), { ssr: false });
const byHeight = (y: number) => regions[y > 1.4 ? 0 : y > 1.07 ? 1 : y > 0.84 ? 2 : 4];

export function Finder() {
  const [region, setRegion] = useState<Region | null>(null);
  const [symptom, setSymptom] = useState<Symptom | null>(null);
  const [ready, setReady] = useState(false);
  const live = useCallback(() => setReady(true), []);
  const still = useStill();
  const choose = useCallback((r: Region | null) => { setRegion(r); setSymptom(null); }, []);
  const urgent = symptom?.to === "emergency", dept = symptom && !urgent ? departmentBySlug(symptom.to)! : null;

  return (
    <section id="finder" aria-labelledby="finder-h" className="relative overflow-clip bg-gradient-to-b from-floor via-sage to-floor">
      <div className="wrap grid gap-x-10 gap-y-6 py-20 lg:min-h-[56rem] lg:grid-cols-[23rem_1fr_21rem] lg:py-28">
        <div className="contents lg:relative lg:z-10 lg:block">
          <div className="order-1"><h2 id="finder-h" className="h2 focus-in">Where does it hurt?</h2><p className="lede mt-5 text-ink-2">Point to the place on the body, then choose the words that sound most like you.</p></div>
          <div className="order-3 lg:mt-9">
            <div role="group" aria-label="Part of the body" className="flex flex-wrap gap-2">
              {regions.map((r) => <button key={r.id} type="button" aria-pressed={region?.id === r.id} onClick={() => choose(r)} className="chip">{r.label}</button>)}
            </div>
            {region && (
              <ul className="mt-7" key={region.id}>
                {region.symptoms.map((s, i) => (
                  <li key={s.text} className="pop border-t border-ink/15 last:border-b" style={{ animationDelay: `${i * 60}ms` }}>
                    <button type="button" aria-pressed={symptom === s} onClick={() => setSymptom(s)} className="group flex min-h-[3.75rem] w-full items-center gap-0 py-2 text-left text-[1.15rem] aria-pressed:font-semibold">
                      <span aria-hidden="true" className={`grid h-3 shrink-0 place-items-center overflow-hidden transition-[width] duration-500 ease-[var(--ease-out-expo)] ${symptom === s ? "w-7" : "w-0 group-hover:w-7"}`}><span className={`size-3 rounded-full ${s.to === "emergency" ? "bg-emergency" : "bg-theatre"}`} /></span>{s.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="relative order-2 h-[27rem] max-lg:-mx-5 lg:h-auto">
          <div className="absolute inset-0 lg:-inset-x-24 lg:-inset-y-10">
            {/* Stands in until the live figure has loaded, and stays if this device cannot draw it. */}
            <Image src="/media/figure.webp" alt="" fill sizes="(max-width: 1024px) 80vw, 40vw" className={`object-contain transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} />
            <Figure region={region} symptom={symptom} still={still} onPick={(y) => choose(byHeight(y))} onReady={live} />
          </div>
          {region && <button type="button" onClick={() => choose(null)} className="chip pop absolute -bottom-2 left-1/2 -ml-[4.7rem] lg:bottom-0"><RotateCcw className="size-4" aria-hidden="true" />Whole body</button>}
        </div>

        <div aria-live="polite" className="order-4 flex flex-col justify-center">
          {urgent ? (
            <div key="er" className="pop on-dark rounded-[var(--radius-card)] bg-emergency p-7 text-white">
              <h3 className="h3">This needs help now.</h3>
              <p className="mt-3">Call {site.emergency.label} or go to the nearest emergency department. Do not drive yourself, and do not wait for an appointment.</p>
              <a href={site.emergency.href} className="btn btn-paper mt-6"><Phone className="size-5" aria-hidden="true" />Call {site.emergency.label}</a>
            </div>
          ) : dept ? (
            <div key={dept.slug} className="pop overflow-hidden rounded-[var(--radius-card)] bg-paper">
              <div className="relative aspect-[4/3]"><Image src={dept.photo} alt={dept.alt} fill sizes="(max-width: 1024px) 100vw, 340px" className="slow-zoom object-cover" /></div>
              <div className="p-6">
                <h3 className="h3">{dept.name}</h3><p className="mt-1 text-ink-2">Floor {dept.floor}, room {dept.room}</p><p className="mt-3">{dept.hook}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2"><Link href={`/book?department=${dept.slug}`} className="btn btn-sm">Book a visit</Link><Link href={`/departments/${dept.slug}`} className="link font-semibold">About this department</Link></div>
              </div>
            </div>
          ) : region ? <p key={region.id} className="pop text-ink-2 max-lg:hidden">Now pick the words on the left. We will show you which department to see.</p> : (
            <div className="text-ink-2 max-lg:hidden">{ready && <p className="pop mb-5 border-b border-ink/15 pb-5">Drag the body to turn it. Click the part that hurts to look closer.</p>}<p>If someone may be in danger, do not wait. <a href={site.emergency.href} className="link font-semibold text-ink">Call {site.emergency.label}</a>.</p></div>
          )}
          {symptom && <p className="mt-4 text-[0.95rem] text-ink-2">This helps you choose a department. It is not a diagnosis.</p>}
        </div>
      </div>
    </section>
  );
}
