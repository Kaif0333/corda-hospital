import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DoctorCard } from "@/components/doctor-card";
import { Morph, PageView } from "@/components/page-view";
import { LiveHeart } from "@/components/three/live-heart";
import { departmentBySlug, departments } from "@/lib/departments";
import { doctorsIn } from "@/lib/doctors";

export const generateStaticParams = () => departments.map((d) => ({ slug: d.slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: PageProps<"/departments/[slug]">): Promise<Metadata> {
  const d = departmentBySlug((await params).slug);
  return d ? { title: d.name, description: `${d.hook} ${d.intro}`, alternates: { canonical: `/departments/${d.slug}` } } : {};
}

export default async function DepartmentPage({ params }: PageProps<"/departments/[slug]">) {
  const d = departmentBySlug((await params).slug);
  if (!d) notFound();
  const next = departments[(departments.indexOf(d) + 1) % departments.length], team = doctorsIn(d.slug);
  return (
    <PageView head="dark">
      <section className="on-dark relative isolate overflow-hidden bg-night text-white">
        <Morph name={`dept-${d.slug}`}><div className="absolute inset-0 -z-10 overflow-hidden"><div className={d.slug === "bones" ? "headroom" : "contents"}><Image src={d.photo} alt={d.alt} fill preload fetchPriority="high" sizes="(max-aspect-ratio: 1/1) 120vh, 100vw" className="object-cover" /></div><div className="shade-b absolute inset-0" /></div></Morph>
        <div className="wrap flex min-h-[min(100svh,60rem)] flex-col justify-end pb-14 pt-44 lg:pb-20">
          <h1 className="h1 arrive">{d.name}</h1>
          <p className="lede arrive mt-5" style={{ animationDelay: "0.12s" }}>{d.hook}</p>
          <div className="arrive mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.24s" }}><Link href={`/book?department=${d.slug}`} className="btn btn-paper">Book a visit</Link><Link href={`/find-your-way?to=${d.slug}`} className="btn btn-line">Floor {d.floor}, room {d.room}</Link></div>
        </div>
      </section>

      <section className="wrap grid items-center gap-x-20 gap-y-12 py-20 lg:grid-cols-[1fr_1.05fr] lg:py-32">
        <div className="relative mx-auto aspect-square w-full max-w-[40rem]">
          {d.slug === "heart" ? <LiveHeart /> : <Image src={d.organ} alt={d.organAlt} fill sizes="(max-width: 1024px) 92vw, 46vw" className="focus-in object-contain drop-shadow-[0_40px_40px_rgb(5_23_22/0.28)]" />}
        </div>
        <div>
          <p className="display text-[clamp(1.55rem,2.4vw,2.35rem)] leading-[1.14] tracking-[-0.02em]">{d.intro}</p>
          <h2 className="h3 mt-14">Come to us about</h2>
          <ul className="mt-5 grid gap-x-10 sm:grid-cols-2">{d.treats.map((t) => <li key={t} className="border-t border-rule py-3.5 text-[1.12rem]">{t}</li>)}</ul>
        </div>
      </section>

      <section className="bg-sage py-20 lg:py-28">
        <div className="wrap">
          <h2 className="h2 focus-in">What we do here</h2>
          <dl className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">{d.services.map((s) => <div key={s.name}><dt className="h3 display">{s.name}</dt><dd className="mt-3 max-w-[34rem] text-ink-2">{s.text}</dd></div>)}</dl>
        </div>
      </section>

      <section className="wrap py-20 lg:py-28">
        <h2 className="h2 focus-in">Your doctors</h2>
        <div className="mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-[1.35fr_1fr]">
          <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2">{team.map((x) => <li key={x.slug} className={team.length === 1 ? "sm:col-span-2 sm:max-w-[24rem]" : ""}><DoctorCard d={x} morph sizes="(max-width: 640px) 92vw, 400px" /></li>)}</ul>
          <div className="self-start rounded-[var(--radius-card)] bg-paper p-7 lg:sticky lg:top-28 lg:p-10"><h3 className="h3">Before your first visit</h3><p className="mt-4 text-[1.15rem]">{d.first}</p><Link href={`/book?department=${d.slug}`} className="btn mt-7">Choose a time</Link></div>
        </div>
      </section>

      <Link href={`/departments/${next.slug}`} className="draws on-dark group relative isolate block overflow-hidden bg-night text-white">
        <Image src={next.photo} alt="" fill sizes="(max-aspect-ratio: 1/1) 120vh, 100vw" className="zoom -z-10 object-cover opacity-60" /><span className="shade-l absolute inset-0 -z-10" />
        <span className="wrap flex min-h-[24rem] flex-col justify-end py-12"><span className="text-lg">Next department</span><span className="display stretch mt-2 block text-[clamp(2.6rem,7vw,6rem)]">{next.name}</span></span>
      </Link>
    </PageView>
  );
}
