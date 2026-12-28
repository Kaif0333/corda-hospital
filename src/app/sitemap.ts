import type { MetadataRoute } from "next";
import { articles } from "@/lib/content";
import { departments } from "@/lib/departments";
import { doctors } from "@/lib/doctors";
import { site } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/departments", "/doctors", "/book", "/find-your-way", "/emergency", "/health-checks", "/patients", "/about", "/careers", "/journal", "/contact", "/privacy", "/terms"];
  return [...pages, ...departments.map((d) => `/departments/${d.slug}`), ...doctors.map((d) => `/doctors/${d.slug}`)].map((p) => ({ url: site.url + p })).concat(articles.map((a) => ({ url: `${site.url}/journal/${a.slug}`, lastModified: a.date })));
}
