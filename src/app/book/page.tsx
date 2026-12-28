import type { Metadata } from "next";
import { Booking } from "@/components/booking";
import { PageView } from "@/components/page-view";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Book a visit", description: "Choose a department, a doctor and a time. Book an in-person or video visit at Corda Hospital in a few minutes.", alternates: { canonical: "/book" } };

export default async function Book({ searchParams }: PageProps<"/book">) {
  const q = await searchParams, one = (v: unknown) => (typeof v === "string" ? v : undefined);
  const me = await currentUser(), at = Number(one(q.at));
  return <PageView><Booking key={JSON.stringify(q)} start={{ department: one(q.department) ?? one(q.line), doctor: one(q.doctor), at: Number.isInteger(at) && at > 0 ? at : undefined }} me={me?.role === "patient" ? { name: me.name, email: me.email, phone: me.phone } : null} /></PageView>;
}
