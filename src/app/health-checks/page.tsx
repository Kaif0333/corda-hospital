import type { Metadata } from "next";
import Image from "next/image";
import { CheckPicker } from "@/components/check-picker";
import { PageView } from "@/components/page-view";

export const metadata: Metadata = { title: "Health checks", description: "Three health checks with clear prices. Slide to your age and see which one suits you.", alternates: { canonical: "/health-checks" } };

const prep: [string, string][] = [
  ["The night before", "Eat dinner by 9 pm, then only water. Keep taking your usual medicines unless your doctor has said otherwise."],
  ["In the morning", "Wear something loose and bring your glasses. If you have diabetes, bring your tablets or insulin and take them after your blood test."],
  ["Before you leave", "Breakfast is on us. Then a doctor goes through your first results with you, face to face."],
  ["Three days later", "Your full report arrives in plain language, with what to do next and what you can safely ignore."],
];
export default function HealthChecks() {
  return (
    <PageView>
      <div className="wrap pb-20 pt-36 lg:pb-28 lg:pt-44"><h1 className="h1 arrive mb-16 max-w-[13ch]">A check that fits your age, not a sales target.</h1><CheckPicker /><p className="prose-c mt-8 text-ink-2">Tell us which check you want and we will call to agree a date. Tests are confirmed with a doctor first, so you never pay for one you do not need.</p></div>
      <section className="grid bg-sage lg:grid-cols-[1fr_1.1fr]">
        <div className="relative min-h-[26rem] overflow-hidden"><Image src="/media/photo/hands.webp" alt="A nurse fastens a blood pressure cuff around an older woman's arm" fill sizes="(max-width: 1024px) 100vw, 48vw" className="drift object-cover" /></div>
        <div className="px-5 py-16 lg:py-28 lg:pl-20 lg:pr-[max(1.25rem,calc((100vw-88rem)/2))]"><h2 className="h2 focus-in">How to get ready</h2>
          <dl className="mt-10">{prep.map(([t, p]) => <div key={t} className="border-t border-ink/15 py-6 last:border-b"><dt className="h3 display">{t}</dt><dd className="mt-2 max-w-[36rem] text-ink-2">{p}</dd></div>)}</dl>
        </div>
      </section>
    </PageView>
  );
}
