import type { ReactNode } from "react";
import { PageView } from "./page-view";
export function Legal({ title, lead, items }: { title: string; lead: string; items: { h: string; body: ReactNode }[] }) {
  return (
    <PageView><div className="wrap pb-28 pt-36 lg:pt-44"><h1 className="h1">{title}</h1><p className="lede mt-6 text-ink-2">{lead}</p>
      <div className="mt-16">{items.map((s) => <section key={s.h} className="grid gap-4 border-t border-rule py-9 last:border-b lg:grid-cols-[1fr_1.6fr]"><h2 className="h3">{s.h}</h2><div className="prose-c text-[1.1rem]">{s.body}</div></section>)}</div></div></PageView>
  );
}
