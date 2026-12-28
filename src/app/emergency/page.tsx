import { Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BigWait } from "@/components/big-wait";
import { FirstAid } from "@/components/first-aid";
import { LoopVideo } from "@/components/loop-video";
import { PageView } from "@/components/page-view";
import { db } from "@/db";
import { erStatus } from "@/db/schema";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Emergency", description: "Emergency care at Corda Hospital, open 24 hours. See the current wait, when to call 112 and what to do until help arrives.", alternates: { canonical: "/emergency" } };

const flags = ["Crushing chest pain", "Trouble breathing", "Face drooping or slurred speech", "Bleeding that will not stop", "A fit that lasts over five minutes", "A baby who is floppy or will not wake", "A bad allergic reaction", "Thoughts of ending your life"];

export default async function Emergency() {
  const [wait] = await db.select().from(erStatus).limit(1);
  return (
    <PageView head="dark">
      <section className="on-dark relative isolate overflow-hidden bg-night text-white">
        <div className="absolute inset-0 -z-10"><LoopVideo src="/media/film/emergency.mp4" poster="/media/film/emergency.webp" /><div className="absolute inset-0 bg-night/60" /><div className="shade-l absolute inset-0" /></div>
        <div className="wrap grid min-h-[min(100svh,60rem)] content-end gap-x-14 gap-y-14 pb-16 pt-40 lg:grid-cols-[1.45fr_1fr] lg:items-end">
          <div>
            <h1 className="h1 max-w-[10ch]">Call 112 first. We are open.</h1>
            <p className="lede mt-6">If someone&apos;s life may be at risk, do not drive and do not finish reading this page.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={site.emergency.href} className="btn btn-red !min-h-20 !px-10 !text-2xl"><Phone className="size-7" aria-hidden="true" />Call {site.emergency.label}</a>
              <a href={site.phone.href} className="btn btn-line !min-h-20 !px-8 !text-lg">Call our emergency desk</a>
            </div>
          </div>
          <BigWait initial={wait ?? null} />
        </div>
      </section>
      <section className="wrap py-20 lg:py-28">
        <h2 className="h2 focus-in max-w-[16ch]">Any one of these means call now.</h2>
        <ul className="mt-12 grid gap-x-14 md:grid-cols-2">{flags.map((f) => <li key={f} className="display flex min-h-[5.4rem] items-center border-t border-rule text-[clamp(1.4rem,2.4vw,2.05rem)]">{f}</li>)}</ul>
        <p className="mt-8 max-w-[44rem] text-ink-2">In crisis and not in immediate danger? In India you can call Tele-MANAS, the free national mental health line, on <a className="link text-ink" href="tel:14416">14416</a>, day or night.</p>
      </section>
      <section className="bg-paper py-20 lg:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="lg:sticky lg:top-28 lg:self-start"><h2 className="h2">Until help arrives</h2><p className="mt-5 max-w-[26rem] text-ink-2">Choose what is happening. These are first-aid basics for adults, not a replacement for the person on the phone. Do what they tell you.</p></div>
          <FirstAid />
        </div>
      </section>
      <section className="wrap flex flex-wrap items-center justify-between gap-8 py-16 lg:py-20">
        <div><h2 className="h2">Coming in?</h2><p className="mt-3 text-lg">Use the emergency entrance on the ground floor. It is lit in red and open all night.</p></div>
        <div className="flex flex-wrap gap-3"><Link href="/find-your-way?to=emergency" className="btn">Show me the way</Link><Link href="/#finder" className="btn btn-line">It is not urgent</Link></div>
      </section>
    </PageView>
  );
}
