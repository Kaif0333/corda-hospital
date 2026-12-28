import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/legal";
export const metadata: Metadata = { title: "Terms", description: "The terms for using this website and booking a visit.", alternates: { canonical: "/terms" } };
export default function Terms() {
  return <Legal title="Terms" lead="The short version: be kind, tell us if you cannot come, and never use this website in an emergency." items={[
    { h: "This is a demonstration", body: <p>Corda Hospital is a fictional hospital made to show this website. The people, prices and contact details are samples. No real medical service is provided through it.</p> },
    { h: "Not medical advice", body: <p>Articles, first-aid steps and the body finder give general information. They cannot diagnose you. If you are worried, see a doctor. In an emergency in India, call 112.</p> },
    { h: "Booking", body: <p>A booking holds a time for one person. Give your real name and a phone number that reaches you. If the doctor is called away, we will offer you the next free time.</p> },
    { h: "Cancelling", body: <p>You can cancel for free up to the start of your visit, from <Link className="link" href="/account">your account</Link> or with your reference. It lets someone else have the time.</p> },
    { h: "Paying", body: <p>You pay at the hospital. The fee you see when booking covers the first visit. Tests and treatment are quoted separately before they happen.</p> },
    { h: "Your account", body: <p>Keep your password to yourself. Tell us if you think someone else has used your account.</p> },
  ]} />;
}
