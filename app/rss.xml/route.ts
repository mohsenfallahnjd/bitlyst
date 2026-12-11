import { NextResponse } from "next/server";
import { loadLabDocs, loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const posts = loadMarkdownDocs();
  const lab = loadLabDocs();
  const notes = loadNoteDocs();
  const site = "https://bitlyst.blog";

  const feedEntries = [
    ...posts.map((p) => ({ ...p, url: `${site}/p/${p.slug}` })),
    ...lab.map((exp) => ({ ...exp, url: `${site}/lab/${exp.slug}` })),
    ...notes.map((note) => ({ ...note, url: `${site}/notes/${note.slug}` })),
  ].sort((a, b) => new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime());

  const items = feedEntries
    .map(
      (p) => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <link>${p.url}</link>
      <guid isPermaLink="true">${p.url}</guid>
      <description><![CDATA[${p.summary || ""}]]></description>
      <pubDate>${p.publishedTime ? new Date(p.publishedTime).toUTCString() : ""}</pubDate>
      ${p.authors?.map((a) => `<dc:creator><![CDATA[${a.name}]]></dc:creator>`).join("\n      ") ?? ""}
      ${p.tags?.map((t) => `<category>${escape(t)}</category>`).join("\n      ") ?? ""}
    </item>`
    )
    .join("\n");

  const lastBuild = feedEntries[0]?.publishedTime ? new Date(feedEntries[0].publishedTime) : new Date();

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Bitlyst — Engineering beyond the surface.</title>
    <link>${site}</link>
    <description>An independent engineering publication focused on frontend architecture, JavaScript and browser internals, technical investigations, and practical software engineering.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=UTF-8" },
  });
}
