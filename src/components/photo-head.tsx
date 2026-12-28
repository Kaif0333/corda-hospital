import Image from "next/image";
import type { ReactNode } from "react";
import { LoopVideo } from "./loop-video";

/** A page that opens on a photograph (or a silent film) with its title set over it. */
export function PhotoHead({ src, alt, film, title, lead, headroom, focus = headroom ? "50% 0%" : "50% 50%", children }: { src?: string; alt?: string; film?: string; title: ReactNode; lead?: ReactNode; /** The subject stands close to the top of the picture. */ headroom?: boolean; focus?: string; children?: ReactNode }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-night text-white">
      <div className="absolute inset-0 -z-10">
        {film ? <LoopVideo src={`/media/film/${film}.mp4`} poster={`/media/film/${film}.webp`} /> : <div className={headroom ? "headroom" : "contents"}><Image src={src!} alt={alt ?? ""} fill preload fetchPriority="high" sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" className="slow-zoom object-cover" style={{ objectPosition: focus }} /></div>}
        <div className="shade-b absolute inset-0" />
      </div>
      <div className="wrap flex min-h-[min(100svh,60rem)] flex-col justify-end pb-14 pt-44 lg:pb-20"><h1 className="h1 arrive max-w-[13ch]">{title}</h1>{lead && <p className="lede arrive mt-6 text-white/92" style={{ animationDelay: "0.12s" }}>{lead}</p>}{children && <div className="arrive mt-8" style={{ animationDelay: "0.24s" }}>{children}</div>}</div>
    </section>
  );
}
