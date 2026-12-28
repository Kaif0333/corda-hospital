"use client";
import { useSyncExternalStore } from "react";
import { IST } from "@/lib/time";

const minuteNow = () => { const d = new Date(Date.now() + IST); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const tick = (f: () => void) => { const id = setInterval(f, 20_000); return () => clearInterval(id); };
const windows = [[11 * 60, 13 * 60], [17 * 60, 20 * 60]];
const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1} ${m < 720 ? "am" : "pm"}`;

/** The day from 8 am to 10 pm: solid where visiting is open, with a marker for the time right now in Bengaluru. */
export function VisitingNow() {
  const now = useSyncExternalStore(tick, minuteNow, () => -1);
  const open = windows.find(([a, b]) => now >= a && now < b), next = windows.find(([a]) => now < a) ?? windows[0];
  const start = 8 * 60, span = 14 * 60, at = Math.min(100, Math.max(0, ((now - start) / span) * 100));
  return (
    <div>
      <p className="h3 display" aria-live="polite">{now < 0 ? "Visiting is open twice a day." : open ? `Visiting is open until ${clock(open[1])}.` : `Visiting opens at ${clock(next[0])}.`}</p>
      <div className="relative mt-12 h-24" role="img" aria-label="Visiting hours: 11 am to 1 pm, and 5 pm to 8 pm">
        <span className="absolute inset-x-0 top-3 h-2 rounded-full bg-ink/15" />
        {windows.map(([a, b]) => <span key={a} className="grow-x absolute top-0 h-8 origin-left rounded-[4px] bg-theatre" style={{ left: `${((a - start) / span) * 100}%`, width: `${((b - a) / span) * 100}%` }} />)}
        {windows.map(([a, b]) => <span key={b} className="absolute top-11 -translate-x-1/2 whitespace-nowrap font-semibold" style={{ left: `${(((a + b) / 2 - start) / span) * 100}%` }}>{clock(a)} to {clock(b)}</span>)}
        {now >= start && now <= start + span && <span className="absolute top-4 size-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-theatre bg-white shadow-lg transition-[left] duration-700" style={{ left: `${at}%` }} />}
      </div>
    </div>
  );
}
