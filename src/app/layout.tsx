import type { Metadata, Viewport } from "next";
import { Anek_Latin, Atkinson_Hyperlegible_Next } from "next/font/google";
import { Toaster } from "sonner";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Pointer } from "@/components/pointer";
import { motionScript } from "@/lib/motion";
import { site } from "@/lib/site";
import "./globals.css";

// Anek is drawn in India, for ten Indian scripts, from narrow to wide. Atkinson Hyperlegible was drawn for readers with low vision.
const anek = Anek_Latin({ variable: "--font-anek", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const atkinson = Atkinson_Hyperlegible_Next({ variable: "--font-atkinson", subsets: ["latin"], display: "swap", adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Corda Hospital, Bengaluru | See what your doctor sees", template: "%s | Corda Hospital" },
  description: site.description,
  openGraph: { type: "website", siteName: site.legalName, locale: "en_IN", title: "Corda Hospital, Bengaluru", description: site.description },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0d3b38", width: "device-width", initialScale: 1 };

const jsonLd = {
  "@context": "https://schema.org", "@type": "Hospital", name: site.legalName, url: site.url, telephone: site.phone.label, email: site.email,
  image: `${site.url}/media/photo/exterior.webp`, availableService: { "@type": "EmergencyService", name: "Emergency department", hoursAvailable: "Mo-Su 00:00-24:00" },
  address: { "@type": "PostalAddress", streetAddress: site.address[1], addressLocality: "Bengaluru", postalCode: "560001", addressCountry: "IN" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script may mark <html> before React arrives, so that one difference is expected.
    <html lang="en" className={`${anek.variable} ${atkinson.variable} antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: motionScript }} /></head>
      <body>
        <a href="#main" className="btn btn-sm fixed left-4 top-4 z-[130] -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <Pointer />
        <Toaster position="bottom-center" toastOptions={{ style: { background: "#0b2624", color: "#fff", border: "0", borderRadius: "6px", fontSize: "1rem" } }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
