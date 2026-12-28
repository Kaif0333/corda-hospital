"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { useStill } from "../use-still";

// `at` is where the next picture opens from, and what the crop keeps in view.
const scenes = [
  { src: "lobby", at: [52, 58], title: "Walk in.", text: "Give your name at the desk. If you would rather not find the way alone, a patient guide walks with you.", alt: "An older couple talk to a receptionist at the oak front desk while a man waits with a book" },
  { src: "hands", at: [56, 52], title: "Get checked over.", text: "A nurse takes your blood pressure and a list of your medicines before you see the doctor.", alt: "A nurse fastens a blood pressure cuff around an older woman's arm" },
  { src: "consult", at: [42, 44], title: "Say what is wrong.", text: "A first visit is 30 minutes. That is long enough to say the thing you nearly did not mention.", alt: "A grey-haired doctor leans forward to listen to two women" },
  { src: "mri", at: [58, 50], title: "Look inside.", text: "Blood tests and scans are in the same building. Most happen the same morning, and your doctor goes through the pictures with you.", alt: "Seen through a control room window, a radiographer settles a patient on the bed of an MRI scanner" },
  { src: "home", at: [50, 55], title: "Go home.", text: "Your medicines are ready at the door. A nurse calls the next day to see how you are doing.", alt: "A woman is helped from a wheelchair into a car by her daughter and a porter" },
];
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One visit, told in five photographs. Each one opens through the last. */
export function Visit() {
  const box = useRef<HTMLElement>(null), still = useStill();
  useEffect(() => {
    if (still) return;
    const el = box.current!, items = [...el.querySelectorAll<HTMLElement>("li")];
    let id = 0;
    const draw = () => {
      id = 0;
      const r = el.getBoundingClientRect(), room = r.height - innerHeight; if (r.top > innerHeight || r.bottom < 0) return;
      const p = Math.min(1, Math.max(0, -r.top / room)) * (scenes.length - 1);
      items.forEach((li, i) => {
        const open = i ? ease(i - 0.62, i - 0.05, p) : 1, gone = i < scenes.length - 1 ? ease(i + 0.62, i + 0.95, p) : 0, [pic, words] = li.children as unknown as HTMLElement[];
        li.style.visibility = open <= 0 || gone >= 1 ? "hidden" : "visible";
        li.style.clipPath = open < 1 ? `circle(${open * 125}% at ${scenes[i].at[0]}% ${scenes[i].at[1]}%)` : "none";
        (pic.firstElementChild as HTMLElement).style.transform = `scale(${1.16 - 0.1 * ease(i - 0.62, i + 0.4, p) + 0.12 * gone})`;
        const say = (i ? ease(i - 0.22, i + 0.02, p) : 1) * (i < scenes.length - 1 ? 1 - ease(i + 0.3, i + 0.5, p) : 1);
        words.style.opacity = String(say); words.style.transform = `translateY(${(1 - say) * 26}px)`;
      });
    };
    const on = () => { id ||= requestAnimationFrame(draw); };
    draw(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(id); items.forEach((li) => { const [pic, words] = li.children; for (const e of [li, words, pic.firstElementChild as HTMLElement]) for (const s of ["visibility", "clip-path", "opacity", "transform"]) (e as HTMLElement).style.removeProperty(s); }); };
  }, [still]);
  return (
    <section ref={box} aria-label="One visit, start to finish" className="on-dark relative h-[520svh] bg-night text-white motion-reduce:h-auto">
      <ol className="sticky top-0 h-svh overflow-hidden motion-reduce:relative motion-reduce:h-auto">
        {scenes.map((s, i) => (
          <li key={s.src} className={`absolute inset-0 overflow-hidden motion-reduce:relative motion-reduce:h-[80svh] ${i ? "invisible motion-reduce:visible" : ""}`}>
            <div className="absolute inset-0"><Image src={`/media/photo/${s.src}.webp`} alt={s.alt} fill sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" className="object-cover" style={{ objectPosition: `${s.at[0]}% 50%` }} /><div className="shade-b absolute inset-0" /></div>
            <div className="absolute inset-0"><div className="wrap flex h-full flex-col justify-end pb-14 lg:pb-20"><h2 className="h1">{s.title}</h2><p className="lede mt-5">{s.text}</p></div></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
