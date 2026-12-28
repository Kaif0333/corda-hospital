import { Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Building } from "@/components/building";
import { DoctorCard } from "@/components/doctor-card";
import { ErWait } from "@/components/er-wait";
import { DepartmentList } from "@/components/home/departments";
import { Finder } from "@/components/home/finder";
import { Hero } from "@/components/home/hero";
import { Visit } from "@/components/home/visit";
import { LoopVideo } from "@/components/loop-video";
import { PageView } from "@/components/page-view";
import { Rail } from "@/components/rail";
import { db } from "@/db";
import { erStatus } from "@/db/schema";
import { articles } from "@/lib/content";
import { doctors } from "@/lib/doctors";
import { site } from "@/lib/site";
import { nextFree } from "@/lib/slots";
import { fmtWhen } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [free, [wait]] = await Promise.all([nextFree(), db.select().from(erStatus).limit(1)]);
  const soon = doctors.filter((d) => free[d.slug]).sort((a, b) => free[a.slug]! - free[b.slug]!).slice(0, 4);
  const [lead, ...rest] = articles;
  return (
    <PageView head="dark">
      <Hero />
      <Finder />

      <section aria-labelledby="dep" className="wrap py-20 lg:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 lg:mb-16"><h2 id="dep" className="h2 focus-in max-w-[15ch]">Eight departments that talk to each other.</h2><Link href="/departments" className="link inline-flex min-h-11 items-center text-lg font-semibold">See all departments</Link></div>
        <DepartmentList />
      </section>

      <section className="on-dark relative h-[185svh] bg-floor text-white motion-reduce:h-auto">
        <div className="sticky top-0 h-svh overflow-hidden motion-reduce:relative">
          <div className="lens-in absolute inset-0 bg-night" style={{ "--lx": "62%", "--ly": "42%" } as React.CSSProperties}>
            <LoopVideo src="/media/film/theatre.mp4" poster="/media/film/theatre.webp" />
            <div className="shade-l absolute inset-0 max-lg:hidden" /><div className="shade-b absolute inset-0 lg:hidden" />
            <div className="wrap absolute inset-0 flex flex-col justify-end pb-16 lg:pb-24"><h2 className="h1 max-w-[11ch]">The surgeon you meet is the surgeon who operates.</h2><p className="lede mt-6 max-w-[29rem] text-white/90">They explain the plan beforehand, lead the operation, and come to see you when you wake up.</p></div>
          </div>
        </div>
      </section>

      <Building />

      <section aria-labelledby="docs" className="overflow-clip py-20 lg:py-28">
        <Rail label="doctors" head={<h2 id="docs" className="h2 focus-in max-w-[14ch]">Meet your doctor before you come.</h2>}>
          {doctors.map((d) => <li key={d.slug} className="w-[min(76vw,21rem)] shrink-0"><DoctorCard d={d} next={free[d.slug]} morph /></li>)}
        </Rail>
      </section>

      <Visit />

      <section aria-labelledby="er" className="on-dark relative isolate overflow-hidden bg-night text-white">
        <div className="absolute inset-0 -z-10"><LoopVideo src="/media/film/emergency.mp4" poster="/media/film/emergency.webp" /><div className="shade-l absolute inset-0" /></div>
        <div className="wrap flex min-h-[42rem] flex-col justify-center py-24">
          <h2 id="er" className="h1 max-w-[9ch]">Emergency never closes.</h2>
          <p className="lede mt-6 max-w-[29rem]"><ErWait initial={wait ?? null} /> The most urgent people are always seen first.</p>
          <div className="mt-9 flex flex-wrap gap-3"><a href={site.emergency.href} className="btn btn-red"><Phone className="size-5" aria-hidden="true" />Call {site.emergency.label}</a><Link href="/emergency" className="btn btn-line">What to do now</Link></div>
        </div>
      </section>

      <section aria-labelledby="read" className="wrap py-20 lg:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6"><h2 id="read" className="h2 focus-in">Worth five minutes.</h2><Link href="/journal" className="link inline-flex min-h-11 items-center text-lg font-semibold">All articles</Link></div>
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[1.55fr_1fr]">
          <Link href={`/journal/${lead.slug}`} className="draws group block"><span className="block overflow-hidden rounded-[var(--radius-card)] bg-sage"><Image src={lead.image} alt={lead.alt} width={2000} height={1125} sizes="(max-width: 1024px) 100vw, 58vw" className="zoom aspect-[16/10] w-full object-cover" /></span><span className="display mt-6 block max-w-[22ch] text-[clamp(1.8rem,3vw,2.8rem)]">{lead.title}</span><span className="lede mt-3 block text-ink-2">{lead.dek}</span></Link>
          <ul className="grid content-start">
            {rest.map((a) => <li key={a.slug} className="border-t border-rule last:border-b"><Link href={`/journal/${a.slug}`} className="draws group grid grid-cols-[1fr_8.5rem] items-center gap-6 py-6"><span><span className="display block text-[1.45rem] leading-[1.08]">{a.title}</span><span className="mt-2 block text-ink-2">{a.minutes} minute read</span></span><span className="block overflow-hidden rounded-[var(--radius-card)] bg-sage"><Image src={a.image} alt="" width={300} height={300} sizes="140px" className="zoom aspect-square object-cover" /></span></Link></li>)}
          </ul>
        </div>
      </section>

      <section aria-labelledby="book" className="on-dark relative isolate overflow-hidden bg-theatre text-white">
        <div className="absolute inset-0 -z-10 overflow-hidden"><Image src="/media/photo/garden.webp" alt="A grandmother in a wheelchair and her grandson look at a phone together under a tree in the hospital garden" fill sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" className="drift object-cover object-[80%_50%]" /><div className="shade-b absolute inset-0" /></div>
        <div className="wrap flex min-h-[min(100svh,58rem)] flex-col justify-end pb-16 pt-60 lg:pb-20">
          <h2 id="book" className="h1 max-w-[10ch]">Come in. We will take a look.</h2>
          <div className="mt-9 grid gap-x-14 gap-y-8 lg:grid-cols-[auto_1fr] lg:items-end">
            <Link href="/book" className="btn btn-paper !min-h-16 justify-self-start !px-9 !text-xl">Book a visit</Link>
            <div><p className="font-semibold">Free soonest</p><ul className="mt-3 flex flex-wrap gap-2">{soon.map((d, i) => <li key={d.slug} className={i > 1 ? "max-sm:hidden" : ""}><Link href={`/book?doctor=${d.slug}`} className="chip !bg-night/60 hover:!bg-night/85">{d.name}, {fmtWhen(free[d.slug]!)}</Link></li>)}</ul></div>
          </div>
        </div>
      </section>
    </PageView>
  );
}
