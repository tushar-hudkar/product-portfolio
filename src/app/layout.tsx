import type { Metadata } from "next";
import { Caveat, Geist, Geist_Mono, Mona_Sans } from "next/font/google";
import localFont from "next/font/local";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The portfolio's own typeface (2026-12-08): clear, sharp and crisp, close to Dresma's Instrument Sans but its own.
// Geist and Editor's Note stay loaded only for the project story pages that still use them (Fairmarq, Maayka, Amazon Listing labels).
const monaSans = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
});

const editorsNote = localFont({
  variable: "--font-editors-note",
  src: [
    { path: "../fonts/EditorsNote-Regular.otf", weight: "400", style: "normal" },
    { path: "../fonts/EditorsNote-Italic.otf", weight: "400", style: "italic" },
  ],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.role}`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  // Fallback for pages without their own; each page sets a complete set via pageMetadata
  // (src/lib/metadata.ts). The preview image itself is src/app/opengraph-image.jpg.
  openGraph: {
    title: `${site.name} — ${site.role}`,
    description: site.description,
    type: "website",
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // globals.css scrolls smoothly; this lets Next switch that off while changing pages, so a new page starts at the
      // top instead of stopping partway (Next 16 only does this when asked).
      data-scroll-behavior="smooth"
      className={`${monaSans.variable} ${geistSans.variable} ${geistMono.variable} ${editorsNote.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-background"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
