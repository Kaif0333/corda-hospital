"use client";
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

type Base = { label: string; error?: string; hint?: ReactNode };
export function Field({ label, error, hint, className = "", ...p }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <input id={id} className="field" aria-invalid={!!error} aria-describedby={error || hint ? `${id}-d` : undefined} {...p} />
      {(error || hint) && <p id={`${id}-d`} className={`mt-1.5 text-[0.98rem] ${error ? "font-medium text-[#b80d24]" : "text-ink-2"}`}>{error ?? hint}</p>}
    </div>
  );
}
export function Area({ label, error, hint, className = "", ...p }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <textarea id={id} rows={4} className="field resize-y" aria-invalid={!!error} aria-describedby={error || hint ? `${id}-d` : undefined} {...p} />
      {(error || hint) && <p id={`${id}-d`} className={`mt-1.5 text-[0.98rem] ${error ? "font-medium text-[#b80d24]" : "text-ink-2"}`}>{error ?? hint}</p>}
    </div>
  );
}
