import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { PageView } from "@/components/page-view";
import { currentUser } from "@/lib/auth";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Call, write to or visit Corda Hospital in Bengaluru.", alternates: { canonical: "/contact" } };
export default async function Contact({ searchParams }: PageProps<"/contact">) {
  const { topic } = await searchParams, me = await currentUser();
  return (
    <PageView><div className="wrap grid gap-14 pb-28 pt-36 lg:grid-cols-[1fr_1.15fr] lg:pt-44">
      <div><h1 className="h1 max-w-[8ch]">Talk to us.</h1><p className="lede mt-6 text-ink-2">A person reads every message. If it is urgent, please do not write: <Link href="/emergency" className="link font-semibold text-ink">go here instead</Link>.</p>
        <address className="mt-12 not-italic">
          <a href={site.phone.href} className="draws group block border-t border-rule py-6"><span className="text-ink-2">Call</span><span className="display stretch block whitespace-nowrap text-[clamp(1.6rem,3vw,2.5rem)]">{site.phone.label}</span></a>
          <a href={`mailto:${site.email}`} className="draws group block border-t border-rule py-6"><span className="text-ink-2">Write</span><span className="display stretch block whitespace-nowrap text-[clamp(1.6rem,3vw,2.5rem)]">{site.email}</span></a>
          <Link href="/find-your-way" className="draws group block border-y border-rule py-6"><span className="text-ink-2">Visit</span><span className="display stretch block text-[clamp(1.6rem,3vw,2.5rem)]">{site.address[1]}</span><span className="mt-1 block">{site.address[2]}. {site.hours.opd}</span></Link>
        </address></div>
      <ContactForm key={String(topic)} topic={typeof topic === "string" ? topic.slice(0, 80) : undefined} me={me?.role === "patient" ? me : null} />
    </div></PageView>
  );
}
