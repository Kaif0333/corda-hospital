import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Morph, PageView } from "@/components/page-view";
import { departments } from "@/lib/departments";

export const metadata: Metadata = { title: "Departments", description: "Heart, brain, bones, children, maternity, cancer, digestive and lung care at Corda Hospital, on four floors of one building.", alternates: { canonical: "/departments" } };

export default function Departments() {
  return (
    <PageView>
      <div className="wrap pb-14 pt-36 lg:pb-20 lg:pt-44">
        <h1 className="h1 arrive max-w-[12ch]">What needs looking at?</h1>
        <p className="lede mt-6 text-ink-2">Eight departments, each with its own specialists, wards and nurses. Not sure which is right? <Link href="/#finder" className="link text-ink">Show us where it hurts</Link>.</p>
      </div>
      <ul className="wrap grid gap-x-6 gap-y-14 pb-28 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-24">
        {departments.map((d, i) => { const wide = i % 4 === 0 || i % 4 === 3; return (
          <li key={d.slug} className={wide ? "lg:col-span-7" : "lg:col-span-5"}>
            <Link href={`/departments/${d.slug}`} className="draws group block">
              <span className="relative block">
                <Morph name={`dept-${d.slug}`}><span className="relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-sage lg:aspect-auto lg:h-[31rem]"><Image src={d.photo} alt="" fill preload={i === 0} sizes={wide ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 58vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"} className="zoom object-cover" /></span></Morph>
                <Image src={d.organ} alt="" width={600} height={600} sizes="220px" className="absolute -bottom-9 right-4 w-[clamp(7rem,13vw,12rem)] drop-shadow-[0_16px_18px_rgb(5_23_22/0.45)] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-4 group-hover:rotate-3 group-hover:scale-110" />
              </span>
              <span className="display stretch mt-6 block pr-32 text-[clamp(1.9rem,3.2vw,3.1rem)]">{d.name}</span>
              <span className="mt-2 block text-ink-2">{d.hook} Floor {d.floor}, room {d.room}.</span>
            </Link>
          </li>); })}
      </ul>
    </PageView>
  );
}
