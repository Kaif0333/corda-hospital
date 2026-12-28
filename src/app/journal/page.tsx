import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Morph, PageView } from "@/components/page-view";
import { articles } from "@/lib/content";

export const metadata: Metadata = { title: "Journal", description: "Short, plain articles from the teams at Corda Hospital.", alternates: { canonical: "/journal" } };
export default function Journal() {
  return (
    <PageView>
      <div className="wrap pb-28 pt-36 lg:pt-44">
        <h1 className="h1 arrive max-w-[12ch]">Read this in the waiting room.</h1><p className="lede mb-16 mt-6 text-ink-2">Short pieces in plain words, written by our teams. None takes longer than a cup of tea.</p>
        <ul className="grid gap-x-8 gap-y-16 lg:grid-cols-12">
          {articles.map((a, i) => { const wide = i % 4 === 0 || i % 4 === 3; return (
            <li key={a.slug} className={wide ? "lg:col-span-7" : "lg:col-span-5"}>
              <Link href={`/journal/${a.slug}`} className="draws group block"><Morph name={`article-${a.slug}`}><span className="relative block aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-sage lg:aspect-auto lg:h-[27rem]"><Image src={a.image} alt={a.alt} fill preload={i === 0} sizes="(max-width: 1024px) 100vw, 58vw" className="zoom object-cover" /></span></Morph><span className={`display mt-6 block max-w-[22ch] ${wide ? "text-[clamp(1.9rem,3.3vw,3.1rem)]" : "text-[clamp(1.7rem,2.4vw,2.2rem)]"}`}>{a.title}</span><span className="mt-3 block max-w-[34rem] text-ink-2">{a.dek}</span><span className="mt-3 block font-semibold">{a.minutes} minute read</span></Link>
            </li>); })}
        </ul>
      </div>
    </PageView>
  );
}
