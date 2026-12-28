import type { Metadata } from "next";
import Link from "next/link";
import { PageView } from "@/components/page-view";
import { PhotoHead } from "@/components/photo-head";
import { roles } from "@/lib/content";

export const metadata: Metadata = { title: "Careers", description: "Open roles at Corda Hospital in nursing, physiotherapy, imaging and front of house.", alternates: { canonical: "/careers" } };
export default function Careers() {
  return (
    <PageView head="dark">
      <PhotoHead src="/media/photo/nurses.webp" alt="Four nurses laugh together over their notes at the end of a shift" title="Look after people. We will look after you." lead="Good care needs people who are not running on empty. We staff for that, and we tell you the hard parts before you sign." />
      <section aria-labelledby="roles" className="wrap py-20 lg:py-28"><h2 id="roles" className="h2 focus-in">Open now</h2>
        <ul className="mt-12">{roles.map((r) => <li key={r.slug} className="border-t border-rule last:border-b"><Link href={`/contact?topic=${encodeURIComponent(`Careers: ${r.title}`)}`} className="draws grid items-baseline gap-x-14 gap-y-3 py-9 lg:grid-cols-[1.35fr_1fr]"><span><span className="display stretch block text-[clamp(1.8rem,3.6vw,3.3rem)]">{r.title}</span><span className="mt-2 block font-semibold">{r.team}. {r.type}</span></span><span className="text-ink-2">{r.text}</span></Link></li>)}</ul>
        <p className="mt-10 text-lg">Nothing that fits? <Link className="link" href="/contact?topic=Careers">Tell us what you do well</Link>.</p>
      </section>
    </PageView>
  );
}
