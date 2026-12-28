import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Morph, PageView } from "@/components/page-view";
import { articles } from "@/lib/content";
import { departmentBySlug } from "@/lib/departments";

export const generateStaticParams = () => articles.map((a) => ({ slug: a.slug }));
export const dynamicParams = false;
const get = (slug: string) => articles.find((a) => a.slug === slug);
export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const a = get((await params).slug);
  return a ? { title: a.title, description: a.dek, alternates: { canonical: `/journal/${a.slug}` }, openGraph: { type: "article", title: a.title, description: a.dek, images: [a.image], publishedTime: a.date } } : {};
}
const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function ArticlePage({ params }: PageProps<"/journal/[slug]">) {
  const a = get((await params).slug);
  if (!a) notFound();
  const d = departmentBySlug(a.dept)!, more = articles.filter((x) => x !== a).slice(0, 2);
  return (
    <PageView>
      <article>
        <header className="wrap pb-12 pt-36 lg:pb-16 lg:pt-44"><h1 className="h1 arrive max-w-[14ch]">{a.title}</h1><p className="lede mt-7 text-ink-2">{a.dek}</p><p className="mt-6">{a.author}, <time dateTime={a.date}>{date.format(new Date(a.date))}</time>. {a.minutes} minute read.</p></header>
        <div className="px-3"><Morph name={`article-${a.slug}`}><div className="relative h-[clamp(18rem,56vw,48rem)] overflow-hidden rounded-[var(--radius-card)]"><Image src={a.image} alt={a.alt} fill preload fetchPriority="high" sizes="100vw" className="object-cover" /></div></Morph></div>
        <div className="mx-auto max-w-[44rem] px-5 py-16 text-[1.25rem] leading-[1.65] lg:py-24">
          {a.body.map((b) => <section key={b.p} className="mb-10 last:mb-0">{b.h && <h2 className="mb-3 text-[1.9rem] leading-[1.12] tracking-[-0.02em]">{b.h}</h2>}<p>{b.p}</p></section>)}
          <div className="mt-16 flex flex-wrap items-center gap-6 rounded-[var(--radius-card)] bg-sage p-6 sm:p-8"><Image src={d.organ} alt="" width={240} height={240} className="size-24" /><p className="display min-w-52 flex-1 text-[1.6rem] leading-[1.12]">Want to talk to someone about this?</p><Link href={`/book?department=${d.slug}`} className="btn">Book a visit</Link></div>
        </div>
      </article>
      <section className="wrap border-t border-rule py-16 lg:py-20"><h2 className="h2">Read next</h2><ul className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2">{more.map((m) => <li key={m.slug}><Link href={`/journal/${m.slug}`} className="draws group block"><span className="relative block aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] bg-sage"><Image src={m.image} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="zoom object-cover" /></span><span className="display mt-5 block text-[1.8rem]">{m.title}</span><span className="mt-2 block text-ink-2">{m.dek}</span></Link></li>)}</ul></section>
    </PageView>
  );
}
