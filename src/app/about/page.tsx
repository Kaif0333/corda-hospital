import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageView } from "@/components/page-view";
import { PhotoHead } from "@/components/photo-head";

export const metadata: Metadata = { title: "About", description: "Why Corda Hospital turns the screen towards you, and what our doctors and nurses hold themselves to.", alternates: { canonical: "/about" } };
const promises: [string, string][] = [
  ["Say it plainly.", "No one leaves with a word they do not understand. If we use one, stop us."],
  ["Never make people guess.", "Where to go, what it costs, how long it takes. We say it before you ask."],
  ["Take the time.", "Thirty minutes for a first visit, every time, for everyone."],
  ["Do less when less is right.", "A test you do not need is not good care. We will tell you when to wait."],
];
export default function About() {
  return (
    <PageView head="dark">
      <PhotoHead headroom src="/media/photo/ward.webp" alt="Two doctors sit and talk with a man in his hospital bed" title="We turn the screen towards you." lead="Corda is the Latin word for hearts. It is a hospital where you see what your doctor sees, and hear it in words you can use." />
      <section className="wrap grid gap-x-20 gap-y-12 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-32">
        <h2 className="h2 focus-in max-w-[14ch]">It started with a folder nobody could read.</h2>
        <div className="prose-c text-[1.2rem] text-ink-2 lg:pt-3"><p>Most people leave a hospital with a folder. There are scans in it, and pages of numbers, and a letter written from one doctor to another. The person it is about is often the only one who cannot read it.</p><p>So we started somewhere else. Every room has a second screen, facing the patient. Every report comes with a page in plain words. And every first visit is long enough to go through both.</p></div>
      </section>
      <section className="grid gap-3 px-3 lg:grid-cols-[1.6fr_1fr]">
        {[["consult", "A grey-haired doctor leans forward to listen to two women"], ["hands", "A nurse fastens a blood pressure cuff around an older woman's arm"]].map(([s, alt]) => <div key={s} className="relative h-[clamp(20rem,46vw,46rem)] overflow-hidden rounded-[var(--radius-card)]"><Image src={`/media/photo/${s}.webp`} alt={alt} fill sizes="(max-width: 1024px) 100vw, 62vw" className="drift object-cover" /></div>)}
      </section>
      <section aria-labelledby="promise" className="wrap py-20 lg:py-32">
        <h2 id="promise" className="h3 text-ink-2">What we hold ourselves to</h2>
        <ul className="mt-8">{promises.map(([t, p]) => <li key={t} className="grid gap-x-14 gap-y-4 border-t border-rule py-10 last:border-b lg:grid-cols-[1.7fr_1fr] lg:items-end lg:py-14"><h3 className="h1 focus-in !text-[clamp(2.5rem,6.4vw,6.2rem)]">{t}</h3><p className="lede text-ink-2">{p}</p></li>)}</ul>
      </section>
      <section className="on-dark relative isolate overflow-hidden bg-night text-white"><Image src="/media/photo/exterior.webp" alt="Corda Hospital, a six-storey concrete building among rain trees" fill sizes="(max-aspect-ratio: 1/1) 160vh, 100vw" className="-z-10 object-cover" /><div className="shade-b absolute inset-0 -z-10" /><div className="wrap flex min-h-[46rem] flex-col justify-end py-16"><h2 className="h1 max-w-[12ch]">Work here, or come and be looked after.</h2><div className="mt-8 flex flex-wrap gap-3"><Link href="/careers" className="btn btn-paper">See open roles</Link><Link href="/doctors" className="btn btn-line">Meet the doctors</Link></div></div></section>
    </PageView>
  );
}
