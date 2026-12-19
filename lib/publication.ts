import type { Metadata } from "next";

export const site = "https://bitlyst.blog";
export const tagline = "Engineering beyond the surface.";
export const description =
  "Practical guides, engineering notes, and release news on JavaScript, React, Next.js, browser internals, and software design by Mohsen Fallahnejad.";

export function pageMetadata(
  path: string,
  title: string,
  summary: string,
  type: "website" | "profile" = "website"
): Metadata {
  const social = { title: `${title} · Bitlyst`, description: summary };
  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: { ...social, url: path, siteName: "Bitlyst", type, locale: "en_US" },
    twitter: { ...social, card: "summary_large_image", creator: "@themohsenme" },
  };
}

export function jsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function lastUpdated(entries: { publishedTime?: string; modifiedTime?: string }[]) {
  let latest = Number.NEGATIVE_INFINITY;
  for (const entry of entries) {
    for (const date of [entry.modifiedTime, entry.publishedTime]) {
      if (date && Date.parse(date) > latest) {
        latest = Date.parse(date);
      }
    }
  }
  return Number.isFinite(latest) ? new Date(latest) : undefined;
}
