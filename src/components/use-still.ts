"use client";
import { useSyncExternalStore } from "react";
import { holdStill } from "@/lib/motion";
const sub = (f: () => void) => {
  const asks = matchMedia("(prefers-reduced-motion: reduce)"), chosen = new MutationObserver(f);
  asks.addEventListener("change", f); chosen.observe(document.documentElement, { attributeFilter: ["data-motion"] });
  return () => { asks.removeEventListener("change", f); chosen.disconnect(); };
};
/** True while the site should hold still (see lib/motion.ts). */
export const useStill = () => useSyncExternalStore(sub, holdStill, () => false);
