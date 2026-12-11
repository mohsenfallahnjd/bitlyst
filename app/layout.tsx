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
  metadataBase: new URL("https://bitlyst.blog/"),
  verification: { google: "eMGNCr40R28Cyd2wGo5npFeZg7W10ElVR0vTfd9CXfQ" },
  icons: {
    icon: [
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { url: "/logo.svg", sizes: "any", type: "image/svg+xml" },
    ],
  },
  title: { default: "Bitlyst — Engineering beyond the surface.", template: "%s · Bitlyst" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  description:
    "An independent engineering publication focused on frontend architecture, JavaScript and browser internals, technical investigations, and practical software engineering.",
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
  alternates: {
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: "Bitlyst RSS" }],
      "text/plain": [{ url: "/llms.txt", title: "Bitlyst llms.txt (for AI agents)" }],
    },
  },
  openGraph: {
    title: "Bitlyst — Engineering beyond the surface.",
    description:
      "An independent engineering publication focused on frontend architecture, JavaScript and browser internals, technical investigations, and practical software engineering.",
    url: "https://bitlyst.blog/",
    siteName: "Bitlyst",
    type: "website",
    locale: "en_US",
    countryName: "United States",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bitlyst — Engineering beyond the surface.",
    description:
      "An independent engineering publication focused on frontend architecture, JavaScript and browser internals, technical investigations, and practical software engineering.",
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
        <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID || ""} />
        <OrgJsonLd />
        <JsonLd />
      </head>
      <body className="font-sans antialiased bg-background-light text-foreground-light dark:bg-background-dark dark:text-foreground-dark transition-colors duration-300">
        <Suspense>
          <RouteProgress />
        </Suspense>
        <Header />
        <main className="container py-10 min-h-[calc(100dvh-233px)]">{children}</main>
        <Footer />
        <ScrollToTop />
        <VisitTracker />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
