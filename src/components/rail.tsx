"use client";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** A rail you can drag, swipe, scroll or step through with buttons. */
export function Rail({ children, label, head }: { children: ReactNode; label: string; head: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const drag = useRef({ on: false, x: 0, left: 0, moved: 0, v: 0 });
  const step = (n: number) => ref.current?.scrollBy({ left: n * Math.min(ref.current.clientWidth * 0.8, 720), behavior: "smooth" });
  return (
    <>
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        {head}
        <div className="flex gap-2">
          <button type="button" onClick={() => step(-1)} aria-label={`Previous ${label}`} className="btn btn-round"><ArrowLeft className="size-6" aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} aria-label={`More ${label}`} className="btn btn-round"><ArrowRight className="size-6" aria-hidden="true" /></button>
        </div>
      </div>
      <ul ref={ref} className="mt-12 flex cursor-grab select-none gap-4 overflow-x-auto px-[max(1.25rem,calc((100vw-88rem)/2))] pb-6 [scrollbar-width:none] active:cursor-grabbing"
        onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0) { delete ref.current!.dataset.dragged; drag.current = { on: true, x: e.clientX, left: ref.current!.scrollLeft, moved: 0, v: 0 }; } }}
        onPointerMove={(e) => { const d = drag.current; if (!d.on) return; if (!e.buttons) { d.on = false; return; } const dx = e.clientX - d.x; d.v = e.movementX; d.moved = Math.max(d.moved, Math.abs(dx)); if (d.moved > 6) ref.current!.dataset.dragged = ""; ref.current!.scrollLeft = d.left - dx; }}
        onPointerUp={() => {
          const d = drag.current; if (!d.on) return; d.on = false;
          let v = d.v * 1.4; const glide = () => { if (Math.abs(v) < 0.5 || d.on || !ref.current) return; ref.current.scrollLeft -= v; v *= 0.94; requestAnimationFrame(glide); }; glide();
        }}
        onClickCapture={(e) => { if (drag.current.moved > 6) { e.preventDefault(); e.stopPropagation(); drag.current.moved = 0; } }}>
        {children}
      </ul>
    </>
  );
}
