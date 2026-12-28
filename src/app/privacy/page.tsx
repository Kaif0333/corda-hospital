import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/legal";
export const metadata: Metadata = { title: "Privacy", description: "What this website collects, why, and how to have it removed.", alternates: { canonical: "/privacy" } };
export default function Privacy() {
  return <Legal title="Privacy" lead="Your health is personal. This page says exactly what the website keeps, in words you can read once." items={[
    { h: "What we collect", body: <p>When you book: your name, phone, email, the doctor and time, and anything you choose to write about your reason. When you create an account: the same contact details and a scrambled version of your password that we cannot read. When you write to us: your message and how to reply.</p> },
    { h: "Why we need it", body: <p>To run your visit, to reach you if something changes, and to answer you. We do not use it for advertising, and we do not sell it.</p> },
    { h: "Who can see it", body: <p>Staff who are signed in to the staff desk. Anyone with both your booking reference and your phone number can see and cancel that one booking, so keep the reference to yourself.</p> },
    { h: "Cookies", body: <p>One cookie, and only if you sign in. It keeps you signed in for up to 14 days and is removed when you sign out. There are no advertising or tracking cookies.</p> },
    { h: "What stays on your device", body: <p>What you choose in the body finder, the health-check slider and the packing list is never sent to us.</p> },
    { h: "Your choices", body: <p>You can ask for a copy of your information, ask us to correct it, or ask us to delete it. <Link className="link" href="/contact?topic=Medical%20records">Write to us</Link> and we will confirm when it is done. Some medical records must be kept for a period set by law.</p> },
  ]} />;
}
