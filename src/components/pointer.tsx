"use client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { holdStill } from "@/lib/motion";
import { useStill } from "./use-still";

/** Smooth scrolling, and the point where the last click landed: the next page opens from there. */
export function Pointer() {
  const lenis = useRef<Lenis | null>(null), pathname = usePathname(), still = useStill();
  const was = useRef(pathname), back = useRef<string | null>(null);
  useEffect(() => {
    if (holdStill()) return;
    const l = new Lenis({ autoRaf: true, anchors: { offset: -100 }, lerp: 0.11 });
    lenis.current = l;
    const pop = () => { back.current = location.pathname; l.stop(); l.start(); }; // drops any scrolling still in progress
    addEventListener("popstate", pop);
    return () => { removeEventListener("popstate", pop); l.destroy(); lenis.current = null; };
  }, [still]);
  // A new page starts at the top (or at its anchor): drop any glide left over from the last one.
  // A link opens the next page at its top. Loading, reloading and going back leave the place where the reader was.
  useEffect(() => {
    if (was.current === pathname) return;
    was.current = pathname;
    if (back.current !== pathname && !location.hash) lenis.current?.scrollTo(0, { immediate: true, force: true });
    back.current = null;
  }, [pathname]);
  useEffect(() => {
    const root = document.documentElement.style;
    const down = (e: PointerEvent) => { root.setProperty("--tx", `${e.clientX}px`); root.setProperty("--ty", `${e.clientY}px`); };
    const key = (e: KeyboardEvent) => { if (e.key !== "Enter") return; const r = document.activeElement?.getBoundingClientRect(); if (r?.width) { root.setProperty("--tx", `${r.x + r.width / 2}px`); root.setProperty("--ty", `${r.y + r.height / 2}px`); } };
    const over = (e: PointerEvent) => { const b = (e.target as Element).closest?.<HTMLElement>(".btn"); if (!b || b.contains(e.relatedTarget as Node)) return; const r = b.getBoundingClientRect(); b.style.setProperty("--bx", `${e.clientX - r.x}px`); b.style.setProperty("--by", `${e.clientY - r.y}px`); };
    addEventListener("pointerdown", down, true); addEventListener("keydown", key, true); addEventListener("pointerover", over, { passive: true }); addEventListener("pointerout", over, { passive: true });
    return () => { removeEventListener("pointerdown", down, true); removeEventListener("keydown", key, true); removeEventListener("pointerover", over); removeEventListener("pointerout", over); };
  }, []);
  return null;
}
