"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const guides = [
  { id: "breathing", label: "Not breathing", steps: ["Call 112 and put the phone on speaker.", "Lay the person flat on their back. Put the heel of one hand in the centre of the chest, and your other hand on top.", "Push hard and fast, about 5 cm deep, in time with the beat. Let the chest rise fully each time.", "Keep going until help arrives or the person starts to breathe. If someone else is there, swap every two minutes."] },
  { id: "stroke", label: "Stroke", steps: ["Look at the face. Has one side dropped?", "Ask them to raise both arms. Does one drift down?", "Ask them to repeat a sentence. Is their speech slurred or strange?", "If you see any one of these, call 112 now. Note the time it started, and give nothing to eat or drink."] },
  { id: "bleeding", label: "Heavy bleeding", steps: ["Call 112.", "Press firmly on the wound with a clean cloth or your hand, and do not let go.", "If blood soaks through, put another cloth on top. Do not lift the first one.", "Leave anything stuck in the wound where it is, and press on either side of it."] },
  { id: "choking", label: "Choking", steps: ["If they can cough, tell them to keep coughing.", "If they cannot, lean them forward and give up to five firm blows between the shoulder blades.", "Still blocked? Stand behind them and give up to five sharp pulls inwards and upwards above the belly button. For a baby under one, use chest thrusts instead.", "Keep alternating, and call 112. If they stop responding, start chest compressions."] },
  { id: "burn", label: "Burns", steps: ["Hold the burn under cool running water for 20 minutes. Do not use ice.", "Take off rings, watches and clothing nearby, unless they are stuck to the skin.", "Cover it loosely with cling film or a clean cloth. No butter, toothpaste or creams.", "Get help now if it is bigger than the person's hand, on the face, hands or genitals, or if it looks white or charred."] },
];
const BPM = 110;

/** A steady beat for chest compressions, seen and (if you want) heard. */
function Beat() {
  const [sound, setSound] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!sound) return;
    const audio = (ctx.current ??= new AudioContext());
    void audio.resume();
    let next = audio.currentTime + 0.08;
    const plan = () => { while (next < audio.currentTime + 0.4) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.35, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.07); o.connect(g).connect(audio.destination); o.start(next); o.stop(next + 0.08); next += 60 / BPM; } };
    plan();
    const id = setInterval(plan, 120);
    return () => { clearInterval(id); void audio.suspend(); };
  }, [sound]);
  return (
    <div className="mt-8 flex flex-wrap items-center gap-6 rounded-[var(--radius-card)] bg-theatre p-6 text-white on-dark">
      <span aria-hidden="true" className="beat size-20 shrink-0 rounded-full bg-emergency" style={{ animationDuration: `${60 / BPM}s` }} />
      <p className="min-w-48 flex-1"><strong className="display block text-xl">Push with this beat</strong>{BPM} pushes a minute</p>
      <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)} className="btn btn-paper btn-sm">{sound ? <VolumeX className="size-5" aria-hidden="true" /> : <Volume2 className="size-5" aria-hidden="true" />}{sound ? "Stop sound" : "Play sound"}</button>
    </div>
  );
}

export function FirstAid() {
  const [id, setId] = useState(guides[0].id);
  const g = guides.find((x) => x.id === id)!;
  return (
    <div>
      <div role="group" aria-label="What is happening" className="flex flex-wrap gap-2">{guides.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className="chip !min-h-12 !px-5 text-lg">{x.label}</button>)}</div>
      <div aria-live="polite" className="mt-10">
        <ol key={id}>
          {g.steps.map((s, i) => (
            <li key={s} className="pop grid grid-cols-[3.2rem_1fr] items-baseline border-t border-rule py-6 last:border-b" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="display text-[2.1rem] text-emergency" aria-hidden="true">{i + 1}</span>
              <p className="max-w-[38rem] text-[1.35rem] leading-snug">{s}</p>
            </li>
          ))}
        </ol>
        {id === "breathing" && <Beat />}
      </div>
    </div>
  );
}
