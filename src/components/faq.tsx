import { Plus } from "lucide-react";
export function Faq({ items }: { items: [string, string][] }) {
  return (
    <div>
      {items.map(([q, a]) => (
        <details key={q} name="faq" className="faq group border-t border-rule last:border-b">
          <summary className="flex min-h-20 list-none items-center gap-5 py-4 [&::-webkit-details-marker]:hidden"><span className="display flex-1 text-[clamp(1.25rem,2vw,1.6rem)] leading-tight tracking-[-0.015em]">{q}</span><span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage transition-[background,color,rotate] duration-300 group-open:rotate-45 group-open:bg-theatre group-open:text-white"><Plus className="size-5" aria-hidden="true" /></span></summary>
          <p className="prose-c pb-7 pr-16 text-ink-2">{a}</p>
        </details>
      ))}
    </div>
  );
}
