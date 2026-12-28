/** The mark: a C that is also a lens with something in focus. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path d="M31.600 9.200A15.500 15.500 0 1 0 31.600 30.800" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <circle cx="21.500" cy="20" r="5.500" fill="currentColor" />
    </svg>
  );
}
export function Logo() {
  return <span className="flex items-center gap-2.5"><Mark className="h-8 w-8" /><span className="display text-[1.75rem] leading-none tracking-[-0.045em]">Corda</span></span>;
}
