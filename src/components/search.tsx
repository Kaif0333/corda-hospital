"use client";
import { CornerDownLeft, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { articles } from "@/lib/content";
import { departments } from "@/lib/departments";
import { doctors } from "@/lib/doctors";
import { footerNav } from "@/lib/site";

type Item = { title: string; note: string; href: string; image?: string; find: string };
const items: Item[] = [
  ...departments.map((d) => ({ title: d.name, note: `Department, floor ${d.floor}`, href: `/departments/${d.slug}`, image: d.photo, find: [d.name, ...d.treats, ...d.services.map((s) => s.name)].join(" ") })),
  ...doctors.map((d) => ({ title: d.name, note: d.role, href: `/doctors/${d.slug}`, image: d.photo, find: [d.name, d.role, ...d.focus, ...d.languages].join(" ") })),
  ...articles.map((a) => ({ title: a.title, note: "Journal", href: `/journal/${a.slug}`, image: a.image, find: a.title + a.dek })),
  ...footerNav.flatMap((g) => g.links.map(([title, href]) => ({ title, note: "Page", href, find: title }))),
];

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (words.length ? items.filter((x) => words.every((w) => x.find.toLowerCase().includes(w))) : items.slice(0, 8)).slice(0, 9);
  }, [q]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setI((v) => (v + (e.key === "ArrowDown" ? 1 : -1) + found.length) % Math.max(1, found.length)); }
    if (e.key === "Enter") { e.preventDefault(); list.current?.querySelectorAll("a")[i]?.click(); }
  };
  return (
    <dialog ref={ref} onClose={() => { onClose(); setQ(""); setI(0); }} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label="Search" data-lenis-prevent
      className="m-auto mt-[12vh] w-[min(100%-1.5rem,40rem)] overflow-hidden rounded-[var(--radius-card)] bg-paper text-ink shadow-[0_30px_80px_-20px_rgb(5_23_22/0.6)] backdrop:bg-night/70">
      <div className="flex items-center gap-3 border-b border-rule px-5">
        <Search className="size-5 shrink-0" aria-hidden="true" />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={onKey} role="combobox" aria-expanded="true" aria-controls="search-list" aria-activedescendant={found[i] ? `s-${i}` : undefined} aria-label="Search departments, doctors and symptoms" placeholder="Try knee, Dr Nair or insurance" className="h-16 w-full bg-transparent text-lg outline-none placeholder:text-ink-2" />
      </div>
      <ul ref={list} id="search-list" role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
        {found.map((x, n) => (
          <li key={x.href + x.title} id={`s-${n}`} role="option" aria-selected={n === i}>
            <Link href={x.href} tabIndex={-1} onPointerMove={() => setI(n)} onClick={() => ref.current?.close()} className={`flex min-h-14 items-center gap-4 rounded-[6px] px-3 ${n === i ? "bg-floor" : ""}`}>
              <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-sage">{x.image && open && <Image src={x.image} alt="" fill sizes="48px" className="object-cover object-top" />}</span>
              <span className="flex-1"><span className="font-semibold">{x.title}</span> <span className="text-ink-2">{x.note}</span></span>
              {n === i && <CornerDownLeft className="size-4 text-ink-2" aria-hidden="true" />}
            </Link>
          </li>
        ))}
        {!found.length && <li className="px-4 py-8 text-center text-ink-2">Nothing matches “{q}”. Try a body part, a symptom or a doctor&apos;s name.</li>}
      </ul>
    </dialog>
  );
}
