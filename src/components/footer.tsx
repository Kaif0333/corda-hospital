import Link from "next/link";
import { footerNav, site } from "@/lib/site";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="on-dark relative overflow-hidden bg-theatre text-white">
      {/* One heartbeat, drawn across the page as it scrolls in. */}
      <svg viewBox="0 0 1600 150" className="h-auto w-full min-w-[60rem] text-mist/70" fill="none" aria-hidden="true"><path className="trace" pathLength={1} d="M0 96H640c14 0 18-14 30-14s16 14 30 14h26l10 12 18-92 20 122 14-42h28c18 0 22-24 42-24s24 24 42 24h700" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
      <div className="wrap grid gap-14 pb-12 pt-6 lg:grid-cols-[1.1fr_1.6fr]">
        <div>
          <Logo />
          <address className="mt-7 not-italic text-mist">
            <p>{site.address[1]}<br />{site.address[2]}</p>
            <p className="mt-4 grid justify-items-start gap-1.5 text-white"><a className="link" href={site.phone.href}>{site.phone.label}</a><a className="link" href={`mailto:${site.email}`}>{site.email}</a></p>
            <p className="mt-4">Clinics: {site.hours.opd}<br />Emergency: open 24 hours, every day</p>
          </address>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {footerNav.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="display text-xl">{g.title}</p>
              <ul className="mt-3">{g.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-flex min-h-10 items-center text-mist transition-colors hover:text-white">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="wrap grid gap-3 border-t border-white/15 py-7 text-[0.95rem] text-mist md:grid-cols-2 md:gap-14">
        <p>© 2026 Corda Hospital. Corda is a demonstration hospital: people, prices and contact details are samples, and the photographs were made for this site. In a real emergency in India, call 112.</p>
        <p>Body and organ models are based on <a className="link" href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noreferrer">BodyParts3D</a>, © The Database Center for Life Science, licensed under <a className="link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, and on the Human Reference Atlas, also CC BY 4.0. We changed their materials and level of detail.</p>
      </div>
    </footer>
  );
}
