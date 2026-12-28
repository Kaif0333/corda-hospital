"use client";
import { ChevronDown, Menu, Phone, Search, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { departments } from "@/lib/departments";
import { nav, site } from "@/lib/site";
import { Logo } from "./logo";
import { MotionSwitch } from "./motion-switch";
import { SearchDialog } from "./search";

export function Header() {
  const pathname = usePathname();
  const [mega, setMega] = useState(false), [menu, setMenu] = useState(false), [search, setSearch] = useState(false);
  const [at, setAt] = useState(pathname), [shown, setShown] = useState(0), [opened, setOpened] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), bar = useRef<HTMLElement>(null);
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Close every menu as soon as the page changes.
  if (at !== pathname) { setAt(pathname); setMega(false); setMenu(false); setSearch(false); }
  if (mega && !opened) setOpened(true); // the pictures load the first time the panel opens

  useEffect(() => { const d = dialog.current; if (!d) return; if (menu && !d.open) d.showModal(); if (!menu && d.open) d.close(); }, [menu]);
  useEffect(() => {
    const el = bar.current!;
    let last = scrollY;
    const onScroll = () => {
      const y = Math.max(0, scrollY), d = y - last;
      el.toggleAttribute("data-moved", y > 24);
      if (Math.abs(d) > 6 || y < 24) { el.toggleAttribute("data-hidden", d > 0 && y > 420); last = y; }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
      if (e.key === "Escape") setMega(false);
    };
    const onDown = (e: PointerEvent) => { if (!el.contains(e.target as Node)) setMega(false); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("keydown", onKey); addEventListener("pointerdown", onDown);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("keydown", onKey); removeEventListener("pointerdown", onDown); };
  }, []);

  const hover = (open: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(leave.current);
    if (open) setMega(true); else leave.current = setTimeout(() => setMega(false), 200);
  };
  const item = "flex min-h-11 items-center gap-1 rounded-[6px] px-3 font-medium transition-colors hover:bg-current/10 aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-8 computer:whitespace-nowrap computer:max-xl:px-2";

  return (
    <header ref={bar} className="site-header fixed inset-x-0 top-0 z-50" data-open={mega || undefined} style={{ viewTransitionName: "site-header" }}>
      <div className="wrap flex h-[4.75rem] items-center gap-2">
        <Link href="/" className="mr-3 flex min-h-11 items-center lg:mr-8" aria-label="Corda Hospital, home"><Logo /></Link>
        <nav aria-label="Main" className="hidden flex-1 items-center lg:flex computer:max-[72rem]:hidden">
          {nav.map((n) => n.href === "/departments" ? (
            <button key={n.href} type="button" aria-expanded={mega} aria-controls="mega" aria-current={pathname.startsWith(n.href) ? "page" : undefined} onPointerEnter={hover(true)} onPointerLeave={hover(false)} onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") setMega(!mega); }} className={item}>
              {n.label}<ChevronDown className={`size-4 transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          ) : <Link key={n.href} href={n.href} aria-current={pathname.startsWith(n.href) ? "page" : undefined} className={item}>{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setSearch(true)} className="grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10" aria-label="Search the site"><Search className="size-5" aria-hidden="true" /></button>
          <MotionSwitch />
          <Link href="/account" className="hidden size-11 place-items-center rounded-full transition-colors hover:bg-current/10 sm:grid" aria-label="Your account"><UserRound className="size-5" aria-hidden="true" /></Link>
          <Link href="/emergency" className="btn btn-red btn-sm ml-1 max-sm:!px-3"><Phone className="size-[1.05rem]" aria-hidden="true" /><span className="max-sm:sr-only">Emergency</span></Link>
          <Link href="/book" className="btn btn-paper btn-sm ml-1 shadow-[inset_0_0_0_1.5px_var(--color-rule)] max-[25rem]:hidden"><span>Book<span className="max-sm:sr-only"> a visit</span></span></Link>
          <button type="button" onClick={() => setMenu(true)} className="grid size-11 place-items-center rounded-full hover:bg-current/10 lg:hidden computer:max-[72rem]:grid" aria-label="Open menu"><Menu className="size-6" aria-hidden="true" /></button>
        </div>
      </div>

      <div id="mega" hidden={!mega} onPointerEnter={hover(true)} onPointerLeave={hover(false)} className="pop border-t border-rule bg-floor text-ink shadow-[0_40px_60px_-40px_rgb(5_23_22/0.5)]">
        <div className="wrap grid grid-cols-[1fr_25rem] gap-12 py-9">
          <div>
            <ul className="grid grid-cols-2 gap-x-10">
              {departments.map((d, i) => (
                <li key={d.slug}><Link href={`/departments/${d.slug}`} onPointerEnter={() => setShown(i)} onFocus={() => setShown(i)} onClick={() => setMega(false)} className="draws flex min-h-[4.25rem] items-baseline justify-between gap-4 border-b border-rule py-3"><span className="display stretch whitespace-nowrap text-[1.7rem]">{d.name}</span><span className="whitespace-nowrap text-ink-2">Floor {d.floor}</span></Link></li>
              ))}
            </ul>
            <Link href="/departments" onClick={() => setMega(false)} className="link mt-6 inline-flex min-h-11 items-center font-semibold">See all departments</Link>
          </div>
          <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-sage" aria-hidden="true">
            {opened && departments.map((d, i) => <Image key={d.slug} src={d.photo} alt="" fill sizes="400px" className="object-cover transition-[opacity,scale] duration-700 ease-[var(--ease-out-expo)]" style={{ opacity: i === shown ? 1 : 0, scale: i === shown ? 1 : 1.08 }} />)}
          </div>
        </div>
      </div>

      <dialog ref={dialog} onClose={() => setMenu(false)} aria-label="Menu" className="on-dark m-0 h-dvh w-full bg-theatre text-white" data-lenis-prevent>
        <div className="flex min-h-full flex-col px-5 pb-8 pt-3">
          <div className="flex h-14 items-center justify-between"><Logo /><button type="button" onClick={() => setMenu(false)} className="grid size-12 place-items-center rounded-full bg-white/10" aria-label="Close menu"><X className="size-6" aria-hidden="true" /></button></div>
          <nav aria-label="Mobile" className="mt-7 grid">
            {[...nav, { href: "/account", label: "Your account" }, { href: "/contact", label: "Contact" }].map((n, i) => <Link key={n.href} href={n.href} onClick={() => setMenu(false)} className="pop display border-b border-white/15 py-3 text-[2.1rem]" style={{ animationDelay: `${i * 40}ms` }}>{n.label}</Link>)}
          </nav>
          <ul className="mt-7 grid grid-cols-2 gap-x-6">{departments.map((d) => <li key={d.slug}><Link href={`/departments/${d.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center text-lg text-mist">{d.name}</Link></li>)}</ul>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-8"><Link href="/book" onClick={() => setMenu(false)} className="btn btn-paper">Book a visit</Link><a href={site.emergency.href} className="btn btn-red">Call {site.emergency.label}</a></div>
        </div>
      </dialog>
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </header>
  );
}
