"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { departmentBySlug } from "@/lib/departments";
import { floors } from "@/lib/site";

/** The real building in daylight, with one floor lit and named. Give it `n` to control it from outside. */
export function BuildingPhoto({ n, label, className = "", preload = false }: { n: number; label: string; className?: string; preload?: boolean }) {
  const f = floors.find((x) => x.n === n)!, [top, bottom] = f.band;
  const photo = (alt: string) => <Image src="/media/photo/exterior.webp" alt={alt} fill preload={preload && !!alt} sizes="(max-aspect-ratio: 1/1) 100vh, 100vw" className="object-cover" />;
  return (
    <div className={`relative overflow-hidden bg-theatre ${className}`}>
      <div className="absolute inset-0 brightness-[0.5] saturate-[0.65]">{photo("Corda Hospital, a six-storey concrete building among rain trees, on a wet morning")}</div>
      <div className="absolute inset-0 transition-[clip-path] duration-[900ms] ease-[var(--ease-lens)]" style={{ clipPath: `inset(${top}% 0% ${100 - bottom}% 0%)` }} aria-hidden="true">{photo("")}</div>
      <div className="absolute inset-x-0 border-y-2 border-white/85 transition-[top,height] duration-[900ms] ease-[var(--ease-lens)]" style={{ top: `${top}%`, height: `${bottom - top}%` }} aria-hidden="true" />
      <p className="display absolute left-5 -translate-y-[calc(100%+0.55rem)] text-[1.35rem] text-white [text-shadow:0_1px_14px_rgb(0_0_0/0.9)] transition-[top] duration-[900ms] ease-[var(--ease-lens)] lg:left-7 lg:text-[1.7rem]" style={{ top: `${top}%` }} aria-hidden="true">{label}</p>
    </div>
  );
}

export function Building() {
  const [n, setN] = useState(2);
  const f = floors.find((x) => x.n === n)!;
  return (
    <section aria-labelledby="floors" className="on-dark grid bg-theatre text-white lg:min-h-[54rem] lg:grid-cols-[minmax(0,1fr)_1.45fr]">
      <BuildingPhoto n={n} label={f.name} className="h-[26rem] lg:order-2 lg:h-auto" />
      <div className="flex flex-col justify-center px-5 py-16 lg:py-20 lg:pl-[max(1.25rem,calc((100vw-88rem)/2))] lg:pr-14">
        <h2 id="floors" className="h2 focus-in">Everything under one roof.</h2>
        <p className="lede mt-5 text-mist">Your doctor, your scan and your ward are a lift ride apart.</p>
        <ul className="mt-9">
          {floors.map((x) => (
            <li key={x.n} className="border-t border-white/20 last:border-b">
              <button type="button" aria-expanded={x.n === n} onPointerEnter={(e) => { if (e.pointerType === "mouse") setN(x.n); }} onFocus={() => setN(x.n)} onClick={() => setN(x.n)} className="draws grid min-h-[3.4rem] w-full grid-cols-[2.6rem_1fr] items-center text-left">
                <span className={`display text-[1.7rem] transition-colors duration-300 ${x.n === n ? "" : "text-white/60"}`}>{x.n || "G"}</span><span className={`transition-colors duration-300 ${x.n === n ? "font-semibold" : "text-mist"}`}>{x.what}</span>
              </button>
              {x.n === n && x.depts.length > 0 && <p className="pop flex flex-wrap gap-x-5 pb-3 pl-[2.6rem]">{x.depts.map((s) => <Link key={s} href={`/departments/${s}`} className="link inline-flex min-h-9 items-center">{departmentBySlug(s)!.name}</Link>)}</p>}
            </li>
          ))}
        </ul>
        <Link href="/find-your-way" className="btn btn-paper mt-9 self-start">Get directions</Link>
      </div>
    </section>
  );
}
