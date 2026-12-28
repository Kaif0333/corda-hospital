"use client";
import NumberTicker from "./number-ticker";
import { useWait, type Wait } from "./er-wait";
import { fmtTime } from "@/lib/time";

export function BigWait({ initial }: { initial: Wait }) {
  const w = useWait(initial);
  if (!w) return <p className="h3 display">Ask at the desk for the current wait.</p>;
  return (
    <div>
      <p>Walk-ins are waiting about</p>
      <p className="display mt-2 flex items-baseline gap-3"><span className="text-[clamp(6rem,14vw,12.5rem)] leading-[0.82] tabular-nums"><NumberTicker value={w.waitMinutes} /></span><span className="h3">min</span></p>
      <p className="mt-5">Updated at {fmtTime(w.updatedAt)}. This page refreshes by itself. The most urgent people are always seen first.</p>
    </div>
  );
}
