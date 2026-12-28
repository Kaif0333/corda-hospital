import Image from "next/image";
import Link from "next/link";
import type { Doctor } from "@/lib/doctors";
import { fmtWhen } from "@/lib/time";
import { Morph } from "./page-view";

export function DoctorCard({ d, next, morph = false, className = "", sizes = "(max-width: 640px) 80vw, 340px" }: { d: Doctor; next?: number | null; morph?: boolean; className?: string; sizes?: string }) {
  const photo = <span className="block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sage"><Image src={d.photo} alt={`Portrait of ${d.name}`} width={600} height={800} sizes={sizes} draggable={false} className="zoom size-full object-cover object-top" /></span>;
  return (
    <Link href={`/doctors/${d.slug}`} draggable={false} className={`draws group block ${className}`}>
      {morph ? <Morph name={`doctor-${d.slug}`}>{photo}</Morph> : photo}
      <span className="block pt-4">
        <span className="display stretch block whitespace-nowrap text-[1.55rem]">{d.name}</span>
        <span className="mt-1.5 block text-ink-2 group-[.on-dark_&]:text-mist">{d.role}</span>
        {next !== undefined && <span className="mt-1 block font-semibold">{next ? `Next free ${fmtWhen(next)}` : "Fully booked for now"}</span>}
      </span>
    </Link>
  );
}
