"use client";
import { CirclePause, CirclePlay } from "lucide-react";
import { useLayoutEffect } from "react";
import { chooseMotion, restoreMotion, SWITCH } from "@/lib/motion";
import { useStill } from "./use-still";

/** Turns motion off and on. Only a computer that asks for less motion shows it (the media query is SWITCH in lib/motion.ts). */
export function MotionSwitch() {
  const still = useStill(), label = still ? "Turn motion on" : "Turn motion off";
  // The script in the page head has done this already. React clears the mark once in development, and the computer's setting can change while the page is open.
  useLayoutEffect(() => { const m = matchMedia(SWITCH); restoreMotion(); m.addEventListener("change", restoreMotion); return () => m.removeEventListener("change", restoreMotion); }, []);
  const flip = () => {
    // The still version is much shorter, so stay with the section that is on the screen.
    const at = scrollY > 24 ? [...document.querySelectorAll("main section")].find((s) => s.getBoundingClientRect().bottom > innerHeight / 2) : null;
    chooseMotion(!still);
    if (at) requestAnimationFrame(() => at.scrollIntoView({ behavior: "instant" }));
  };
  return (
    <button type="button" onClick={flip} aria-label={label} title={label} className="hidden size-11 place-items-center rounded-full transition-colors hover:bg-current/10 [@media(prefers-reduced-motion:reduce)]:computer:grid">
      {/* The styles choose the picture, so it is right before the scripts arrive. */}
      <CirclePause className="size-5 motion-reduce:hidden" aria-hidden="true" /><CirclePlay className="hidden size-5 motion-reduce:block" aria-hidden="true" />
    </button>
  );
}
