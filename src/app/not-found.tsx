import type { Metadata } from "next";
import Link from "next/link";
import { PageView } from "@/components/page-view";
import { PhotoHead } from "@/components/photo-head";
export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return <PageView head="dark"><PhotoHead src="/media/photo/corridor.webp" alt="A nurse walks beside an older man with a walking frame along a sunlit corridor" title="Wrong door. Easily done." lead="This page does not exist, or it has moved."><div className="flex flex-wrap gap-3"><Link href="/" className="btn btn-paper">Back to the entrance</Link><Link href="/find-your-way" className="btn btn-line">Find your way</Link></div></PhotoHead></PageView>;
}
