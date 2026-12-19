import { description, site, tagline } from "@/lib/publication";
import "./globals.css";
import { GoogleTagManager } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { JsonLd, OrgJsonLd } from "@/components/JsonLD";
import RouteProgress from "@/components/RouteProgress";
import ScrollToTop from "@/components/ScrollToTop";
import VisitTracker from "@/components/VisitTracker";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafbfc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c10" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(site),
  verification: { google: "eMGNCr40R28Cyd2wGo5npFeZg7W10ElVR0vTfd9CXfQ" },
  icons: {
    icon: [
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { url: "/logo.svg", sizes: "any", type: "image/svg+xml" },
    ],
  },
  title: { default: `Bitlyst — ${tagline}`, template: "%s · Bitlyst" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  description,
  authors: [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me" }],
  keywords: [
    "bitlyst",
    "engineering publication",
    "javascript internals",
    "react architecture",
    "next.js",
    "browser internals",
    "frontend engineering",
    "performance",
    "software engineering",
  ],
  openGraph: {
    title: `Bitlyst — ${tagline}`,
    description,
    url: "https://bitlyst.blog/",
    siteName: "Bitlyst",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `Bitlyst — ${tagline}`,
    description,
    site: "@themohsenme",
    creator: "@themohsenme",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
	  var ls = localStorage.getItem('theme');
	  var sys = window.matchMedia('(prefers-color-scheme: dark)').matches;
	  var dark = ls ? (ls === 'dark') : sys;
	  var root = document.documentElement.classList;
	  dark ? root.add('dark') : root.remove('dark');
	}catch(e){}})();`,
          }}
        />
        {process.env.NEXT_PUBLIC_GTM_ID && <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID} />}
        <link rel="alternate" type="application/rss+xml" href="/rss.xml" title="Bitlyst articles and notes" />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="Bitlyst text index" />
        <OrgJsonLd />
        <JsonLd />
      </head>
      <body className="font-sans antialiased bg-background-light text-foreground-light dark:bg-background-dark dark:text-foreground-dark transition-colors duration-300">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-lg focus:bg-[var(--surface)] focus:p-3"
        >
          Skip to content
        </a>
        <Suspense>
          <RouteProgress />
        </Suspense>
        <Header />
        <main id="main" tabIndex={-1} className="container scroll-mt-16 py-8 sm:py-12 min-h-[calc(100dvh-233px)]">
          {children}
        </main>
        <Footer />
        <ScrollToTop />
        <VisitTracker />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
