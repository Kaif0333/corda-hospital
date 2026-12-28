import type { Metadata } from "next";
import { DoctorGrid } from "@/components/doctor-grid";
import { PageView } from "@/components/page-view";
import { nextFree } from "@/lib/slots";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Doctors", description: "Find a doctor at Corda Hospital by department, condition or language, and see when they are next free.", alternates: { canonical: "/doctors" } };

export default async function Doctors() {
  return (
    <PageView>
      <div className="wrap pb-28 pt-36 lg:pt-44">
        <h1 className="h1 arrive max-w-[11ch]">Find the right doctor.</h1>
        <p className="lede mb-12 mt-6 text-ink-2">Search by what is bothering you, or by the language you are most at home in.</p>
        <DoctorGrid free={await nextFree()} />
      </div>
    </PageView>
  );
}
