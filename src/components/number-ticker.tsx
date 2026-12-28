"use client";
import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";
import { useStill } from "./use-still";

/** Counts from the last value to the new one. The real number is always in the page for screen readers. */
export default function NumberTicker({ value, format = (n: number) => String(n) }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null), from = useRef(value);
  const seen = useInView(ref, { once: true }), still = useStill();
  useEffect(() => {
    if (!ref.current || !seen) return;
    const el = ref.current;
    if (still || from.current === value) { el.textContent = format(value); from.current = value; return; }
    const c = animate(from.current, value, { duration: 0.7, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = format(Math.round(v)); } });
    from.current = value;
    return () => c.stop();
  }, [value, seen, still, format]);
  return <><span className="sr-only">{format(value)}</span><span ref={ref} aria-hidden="true">{format(value)}</span></>;
}
