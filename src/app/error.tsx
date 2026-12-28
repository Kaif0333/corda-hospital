"use client";
import { useEffect } from "react";
import { site } from "@/lib/site";
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <section className="wrap flex min-h-svh flex-col justify-center py-36"><h1 className="h1 max-w-[12ch]">Something went wrong on our side.</h1><p className="lede mt-6 text-ink-2">Nothing you did. Try again, and if it keeps happening, call {site.phone.label}. In an emergency, call 112.</p><div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={() => retry()} className="btn">Try again</button><a href={site.phone.href} className="btn btn-line">Call us</a></div></section>;
}
