"use client";
import { useEffect, useState } from "react";
import { fmtTime } from "@/lib/time";

export type Wait = { waitMinutes: number; updatedAt: number } | null;
/** The emergency wait, refreshed every minute while the page is visible. */
export function useWait(initial: Wait) {
  const [wait, setWait] = useState(initial);
  useEffect(() => {
    const tick = async () => { if (document.hidden) return; try { const r = await fetch("/api/er"); if (r.ok) setWait(await r.json()); } catch { /* keep the last known value */ } };
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return wait;
}
export function ErWait({ initial }: { initial: Wait }) {
  const w = useWait(initial);
  if (!w) return <>Ask the desk for the current wait.</>;
  return <>{w.waitMinutes < 5 ? "No wait right now for walk-ins." : `Walk-ins are waiting about ${w.waitMinutes} minutes.`} Updated at {fmtTime(w.updatedAt)}.</>;
}
