"use client";
import { useEffect, useRef } from "react";
import { useStill } from "./use-still";

/** A silent background clip. It loads when it is close, plays only while visible, and stays a photograph for people who prefer less motion. */
export function LoopVideo({ src, poster, className = "" }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const still = useStill();
  useEffect(() => {
    const v = ref.current!;
    if (still) { v.pause(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "200px" });
    io.observe(v);
    return () => io.disconnect();
  }, [still]);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} className={`size-full object-cover ${className}`} />;
}
