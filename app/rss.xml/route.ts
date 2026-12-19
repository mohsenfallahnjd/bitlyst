import { NextResponse } from "next/server";
import { loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import { description, lastUpdated, site, tagline } from "@/lib/publication";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const posts = loadMarkdownDocs();
  const notes = loadNoteDocs();

  const feedEntries = [
    ...posts.map((p) => ({ ...p, url: `${site}/p/${p.slug}` })),
    ...notes.map((note) => ({ ...note, url: `${site}/notes/${note.slug}` })),
  ].sort((a, b) => new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime());

  const items = feedEntries
    .map(
      (p) => `
    <item>
      <title>${escape(p.title)}</title>
      <link>${escape(p.url)}</link>
      <guid isPermaLink="true">${escape(p.url)}</guid>
      <description>${escape(p.summary || "")}</description>
      <pubDate>${p.publishedTime ? new Date(p.publishedTime).toUTCString() : ""}</pubDate>
      ${p.authors?.map((a) => `<dc:creator>${escape(a.name)}</dc:creator>`).join("\n      ") ?? ""}
      ${p.tags?.map((t) => `<category>${escape(t)}</category>`).join("\n      ") ?? ""}
    </item>`
    )
    .join("\n");

  const lastBuild = lastUpdated(feedEntries);

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Bitlyst — ${tagline}</title>
    <link>${site}</link>
    <description>${escape(description)}</description>
    <language>en-us</language>
    ${lastBuild ? `<lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>` : ""}
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=UTF-8" },
  });
}
