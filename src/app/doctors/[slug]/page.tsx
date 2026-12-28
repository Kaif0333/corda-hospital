import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Morph, PageView } from "@/components/page-view";
import { departmentBySlug } from "@/lib/departments";
import { doctorBySlug } from "@/lib/doctors";
import { slotsFor } from "@/lib/slots";
import { fmtDay, fmtTime } from "@/lib/time";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: PageProps<"/doctors/[slug]">): Promise<Metadata> {
  const d = doctorBySlug((await params).slug);
  return d ? { title: `${d.name}, ${d.role}`, description: d.bio, alternates: { canonical: `/doctors/${d.slug}` } } : {};
}

export default async function DoctorPage({ params }: PageProps<"/doctors/[slug]">) {
  const d = doctorBySlug((await params).slug);
  if (!d) notFound();
  const dept = departmentBySlug(d.dept)!;
  const days = (await slotsFor(d)).map((x) => ({ day: x.day, slots: x.slots.filter((s) => s.free) })).filter((x) => x.slots.length).slice(0, 3);
  const facts: [string, React.ReactNode][] = [["Department", <Link key="d" href={`/departments/${dept.slug}`} className="link">{dept.name}, floor {dept.floor}</Link>], ["Experience", `${d.years} years`], ["Speaks", d.languages.join(", ")], ["Training", d.training.join(", ")], ["Sees a lot of", d.focus.join(", ")], ["First visit", `₹${d.fee.toLocaleString("en-IN")}, 30 minutes`]];
  return (
    <PageView>
      <div className="wrap grid gap-x-16 gap-y-10 pb-20 pt-28 lg:grid-cols-[1fr_1.12fr] lg:pb-28 lg:pt-32">
        <div className="lg:sticky lg:top-28 lg:self-start"><Morph name={`doctor-${d.slug}`}><div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sage max-lg:max-h-[34rem] max-lg:w-full lg:h-[calc(100svh-9.5rem)] lg:max-h-[54rem] lg:w-full lg:min-h-[34rem]"><Image src={d.photo} alt={`Portrait of ${d.name}`} fill preload fetchPriority="high" sizes="(max-width: 1024px) 100vw, 46vw" className="object-cover object-top" /></div></Morph></div>
        <div className="lg:pt-8">
          <h1 className="h1 !text-[clamp(2.9rem,6vw,6rem)]">{d.name}</h1>
          <p className="h3 display mt-4 font-medium text-ink-2">{d.role}</p>
          <p className="lede mt-7">{d.bio}</p>
          <dl className="mt-10">{facts.map(([k, v]) => <div key={k} className="grid gap-x-4 border-t border-rule py-3.5 last:border-b sm:grid-cols-[9rem_1fr]"><dt className="text-ink-2">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          <section className="mt-14">
            <h2 className="h2">Next free times</h2>
            {days.length ? days.map((x) => (
              <div key={x.day} className="mt-7"><h3 className="text-lg font-semibold tracking-normal [font-family:var(--font-sans)]">{fmtDay(x.day)}</h3><ul className="mt-3 flex flex-wrap gap-2">{x.slots.slice(0, 8).map((s) => <li key={s.at}><Link href={`/book?doctor=${d.slug}&at=${s.at}`} className="chip font-semibold tabular-nums hover:!bg-theatre hover:!text-white">{fmtTime(s.at)}</Link></li>)}</ul></div>
            )) : <p className="mt-4">Every slot in the next three weeks is taken. Call us and we will look for a gap.</p>}
            <Link href={`/book?doctor=${d.slug}`} className="btn mt-9">See all times</Link>
          </section>
        </div>
      </div>
    </PageView>
  );
}
