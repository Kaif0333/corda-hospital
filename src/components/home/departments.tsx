"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { departments } from "@/lib/departments";

/** Eight names. The picture beside them opens through a lens for whichever one you are looking at. */
export function DepartmentList() {
  const [[now, was], set] = useState([0, 0]);
  const list = useRef<HTMLUListElement>(null);
  const show = (i: number) => set((v) => (v[0] === i ? v : [i, v[0]]));
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    let last = scrollY, id = 0;
    const read = () => {
      id = 0;
      if (!wide.matches || Math.abs(scrollY - last) < 40) return;
      last = scrollY;
      const mid = innerHeight * 0.48, rows = [...list.current!.children].map((r) => r.getBoundingClientRect());
      if (rows[0].top > innerHeight || rows[rows.length - 1].bottom < 0) return;
      const i = rows.findIndex((r) => r.bottom > mid);
      show(i < 0 ? rows.length - 1 : i);
    };
    const on = () => { id ||= requestAnimationFrame(read); };
    addEventListener("scroll", on, { passive: true });
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(id); };
  }, []);
  return (
    <div className="grid gap-x-24 lg:grid-cols-[1.12fr_1fr]">
      <ul ref={list} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:block">
        {departments.map((d, i) => (
          <li key={d.slug} className="lg:border-t lg:border-rule lg:last:border-b">
            <Link href={`/departments/${d.slug}`} onPointerEnter={() => show(i)} onFocus={() => show(i)} data-on={i === now || undefined} className="draws group block lg:flex lg:min-h-[8.4rem] lg:items-center lg:justify-between lg:gap-6">
              <span className="relative mb-3 block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sage lg:hidden"><Image src={d.photo} alt="" fill sizes="(max-width: 1023px) 50vw, 1px" className="zoom object-cover" /></span>
              <span className="display stretch block text-[clamp(1.35rem,0.6rem+3.5vw,4.1rem)] transition-[color,font-stretch] duration-300 lg:whitespace-nowrap lg:text-ink/55 lg:group-data-[on]:text-ink">{d.name}</span>
              <span className="mt-1 block text-ink-2 lg:mt-0 lg:whitespace-nowrap">Floor {d.floor}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="relative hidden lg:block" aria-hidden="true">
        <div className="sticky top-24 h-[min(calc(100svh-9rem),46rem)]">
          <div className="absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-sage" style={{ "--lx": "0%", "--ly": `${(now + 0.5) * 12.5}%` } as React.CSSProperties}>
            {departments.map((d, i) => <Image key={i === now ? `${d.slug}-on` : d.slug} src={d.photo} alt="" fill sizes="(max-width: 1023px) 1px, 45vw" className={`object-cover ${i === now ? "lens-swap" : ""}`} style={{ zIndex: i === now ? 2 : i === was ? 1 : 0, visibility: i === now || i === was ? "visible" : "hidden" }} />)}
          </div>
          <Image key={departments[now].slug} src={departments[now].organ} alt="" width={1200} height={1200} sizes="22vw" className="set-down absolute -bottom-10 -left-24 z-10 w-[min(21vw,20rem)] drop-shadow-[0_24px_28px_rgb(5_23_22/0.42)]" />
        </div>
      </div>
    </div>
  );
}
