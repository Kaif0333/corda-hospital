"use client";
import { useState } from "react";
import { departmentBySlug, departments } from "@/lib/departments";
import { floors } from "@/lib/site";
import { BuildingPhoto } from "./building";

/** Choose where you are going: the floor lights up on the building and the way there is written out. */
export function Directions({ to }: { to?: string }) {
  const [place, setPlace] = useState<string | null>(to === "emergency" ? to : (departmentBySlug(to ?? "")?.slug ?? null));
  const d = place && place !== "emergency" ? departmentBySlug(place)! : null, n = d?.floor ?? 0, floor = floors.find((f) => f.n === n)!;
  const steps = place === "emergency" ? ["Use the emergency entrance on the ground floor. It is lit in red and open all night.", "The first desk is straight ahead. Tell the nurse what is happening.", "If you cannot walk, call out and someone will come to you."]
    : d ? ["Come in through the main doors. The lifts are straight ahead, past reception.", `Take a lift to the ${floor.name.toLowerCase()}.`, `Follow the signs to room ${d.room} and give your name at the desk.`] : [];
  return (
    <section className="grid bg-floor lg:min-h-[max(100svh,52rem)] lg:grid-cols-[minmax(27rem,1fr)_1.5fr]">
      <div className="px-5 pb-12 pt-32 lg:pl-[max(1.25rem,calc((100vw-88rem)/2))] lg:pr-12 lg:pt-40">
        <h1 className="h1 !text-[clamp(2.9rem,5.4vw,5.4rem)]">Where are you going?</h1>
        <div role="group" aria-label="Destination" className="mt-8 flex flex-wrap gap-2">
          {departments.map((x) => <button key={x.slug} type="button" aria-pressed={place === x.slug} onClick={() => setPlace(x.slug)} className="chip">{x.short}</button>)}
          <button type="button" aria-pressed={place === "emergency"} onClick={() => setPlace("emergency")} className="chip">Emergency</button>
        </div>
        <div aria-live="polite" className="mt-10">
          {steps.length ? <ol key={place}>{steps.map((s, i) => <li key={s} className="pop grid grid-cols-[2.6rem_1fr] border-t border-rule py-5 text-[1.2rem] last:border-b" style={{ animationDelay: `${i * 90}ms` }}><span className="display text-[1.5rem] leading-tight" aria-hidden="true">{i + 1}</span>{s}</li>)}</ol> : <p className="lede text-ink-2">Choose a department and we will show you the floor and the way to the door.</p>}
        </div>
      </div>
      <BuildingPhoto n={n} label={d ? `${d.name}, ${floor.name.toLowerCase()}` : place ? "Emergency, ground floor" : "Main entrance, ground floor"} preload className="h-[30rem] lg:h-auto" />
    </section>
  );
}
