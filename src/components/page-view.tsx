import { ViewTransition, type ReactNode } from "react";

/** Wraps every page. The next page opens through a lens; `head="dark"` lets the header sit clear on a dark opening picture. */
export function PageView({ children, head = "light", className = "" }: { children: ReactNode; head?: "dark" | "light"; className?: string }) {
  return <ViewTransition enter="lens" exit="hold" default="none"><div className={`page bg-floor ${className}`} data-head={head}>{children}</div></ViewTransition>;
}

/** A picture that travels between a list and the page it leads to. */
export function Morph({ name, children }: { name: string; children: ReactNode }) {
  return <ViewTransition name={name} share="morph" default="none">{children}</ViewTransition>;
}
