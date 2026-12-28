"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStill } from "../use-still";
import { newDrive } from "./heart-drive";

const Heart = dynamic(() => import("./heart"), { ssr: false });

/** The beating heart on its own. It turns with the pointer or a drag, and opens while you hold the button. */
export function LiveHeart() {
  const still = useStill(), drive = useRef(newDrive()), [open, setOpen] = useState(false), want = useRef(0), [ready, setReady] = useState(false);
  const drag = useRef<number | null>(null), live = useCallback(() => setReady(true), []);
  useEffect(() => { want.current = open ? 1 : 0; }, [open]);
  useEffect(() => {
    let id = 0;
    const tick = () => { id = requestAnimationFrame(tick); const d = drive.current; d.open += (want.current - d.open) * (still ? 1 : 0.055); d.size = 1.02 - 0.24 * d.open; d.x = 0.5 + 0.09 * d.open; d.y = 0.51; };
    tick();
    const move = (e: PointerEvent) => { const d = drive.current; if (drag.current !== null) { d.turn += (e.clientX - drag.current) * 0.01; drag.current = e.clientX; } else if (e.pointerType === "mouse") { d.px = (e.clientX / innerWidth - 0.5) * 1.6; d.py = (e.clientY / innerHeight - 0.5) * 1.6; } };
    const up = () => { drag.current = null; };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(id); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, [still]);
  return (
    <div className="absolute inset-0 touch-pan-y cursor-grab active:cursor-grabbing" onPointerDown={(e) => { drag.current = e.clientX; }}>
      <Image src="/media/organ/heart.webp" alt="A human heart, seen from the front, with its coronary arteries" fill preload sizes="(max-width: 1024px) 90vw, 45vw" className={`object-contain p-[8%] transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} />
      <Heart drive={drive} still={still} onReady={live} />
      {ready && <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} onPointerDown={(e) => e.stopPropagation()} className="chip pop absolute bottom-3 left-1/2 -ml-[4.6rem] w-[9.2rem] justify-center">{open ? "Close it" : "Look inside"}</button>}
    </div>
  );
}
