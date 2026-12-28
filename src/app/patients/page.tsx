import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { PageView } from "@/components/page-view";
import { PhotoHead } from "@/components/photo-head";
import { VisitingNow } from "@/components/visiting-now";
import { faqs } from "@/lib/content";

export const metadata: Metadata = { title: "Patients and visitors", description: "What to bring, visiting hours, insurance and bills, staying overnight and your rights at Corda Hospital.", alternates: { canonical: "/patients" } };
const pack = ["Photo ID", "Insurance card", "Your medicines, in their boxes", "Old reports and scans", "Phone charger", "Slippers with grip", "Glasses or hearing aids", "Something from home"];

export default function Patients() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.flatMap((g) => g.items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } }))) };
  return (
    <PageView head="dark">
      <PhotoHead film="corridor" title="Someone will walk with you." lead="Everything about coming in, staying over and going home. If it is not here, ask at the front desk or call us.">
        <nav aria-label="On this page" className="flex flex-wrap gap-2"><a href="#visiting" className="chip">Visiting hours</a>{faqs.map((g) => <a key={g.id} href={`#${g.id}`} className="chip">{g.group}</a>)}</nav>
      </PhotoHead>
      <section id="visiting" className="wrap grid gap-x-16 gap-y-10 py-20 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:py-28"><div><h2 className="h2 focus-in">Visiting hours</h2><p className="mt-5 max-w-[27rem] text-ink-2">Parents can stay with their child at any time. In intensive care, the nurse in charge will agree times with you.</p></div><VisitingNow /></section>
      <section className="bg-sage py-20 lg:py-28"><div className="wrap">
        <h2 className="h2 focus-in">What to pack</h2><p className="mt-4 text-ink-2">Tick things off as you go. Nothing is saved.</p>
        <ul className="mt-10 grid gap-x-12 sm:grid-cols-2">{pack.map((t) => <li key={t} className="border-t border-ink/15"><label className="pack flex min-h-[4.5rem] cursor-pointer select-none items-center gap-5 rounded-[6px]"><input type="checkbox" className="sr-only" /><svg viewBox="0 0 32 32" className="size-9 shrink-0 text-theatre" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" /><path d="M9.500 16.500l4.500 4.500 9-10" pathLength={1} stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="display text-[clamp(1.35rem,2.1vw,1.85rem)] transition-opacity duration-300 in-[label:has(:checked)]:opacity-55">{t}</span></label></li>)}</ul>
      </div></section>
      <div className="py-10 lg:py-16">{faqs.map((g) => <section key={g.id} id={g.id} className="wrap grid gap-x-16 gap-y-7 py-10 lg:grid-cols-[1fr_1.7fr] lg:py-14"><h2 className="h2 lg:sticky lg:top-28 lg:self-start">{g.group}</h2><Faq items={g.items} /></section>)}</div>
      <section className="wrap flex flex-wrap items-center justify-between gap-8 border-t border-rule py-16"><h2 className="h2">Still wondering?</h2><Link href="/contact" className="btn">Ask us anything</Link></section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </PageView>
  );
}
