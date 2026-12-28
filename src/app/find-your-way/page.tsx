import type { Metadata } from "next";
import Image from "next/image";
import { Directions } from "@/components/directions";
import { PageView } from "@/components/page-view";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Find your way", description: "Choose a department at Corda Hospital and see its floor, its room and the way there from the front door.", alternates: { canonical: "/find-your-way" } };

export default async function FindYourWay({ searchParams }: PageProps<"/find-your-way">) {
  const { to } = await searchParams;
  return (
    <PageView>
      <Directions key={String(to)} to={typeof to === "string" ? to : undefined} />
      <section className="wrap grid items-center gap-x-20 gap-y-12 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <h2 className="h2 focus-in">Getting to us</h2>
          <dl className="mt-10">
            {[["Address", site.address.slice(1).join(", ")], ["By metro", "The nearest station is a ten minute walk. A free shuttle meets trains from 8 am to 8 pm."], ["By car", "Drop off at the main doors. Parking is under the building, and free for the first hour."], ["Step-free", "Every entrance is level, every lift takes a wheelchair or a bed, and wheelchairs are waiting inside the main doors."]].map(([k, v]) => <div key={k} className="grid gap-1 border-t border-rule py-5 last:border-b sm:grid-cols-[8rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="text-ink-2">{v}</dd></div>)}
          </dl>
        </div>
        <div className="lens-in relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] lg:order-first"><Image src="/media/photo/lobby.webp" alt="The main lobby: an older couple talk to a receptionist at an oak desk while a man waits with a book" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" /></div>
      </section>
    </PageView>
  );
}
