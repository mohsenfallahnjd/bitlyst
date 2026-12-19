import { describe, expect, it, mock } from "bun:test";
import { jsonLd, lastUpdated, pageMetadata } from "@/lib/publication";

mock.module("server-only", () => ({}));
const { searchDocs } = await import("@/lib/search");

describe("Publication metadata", () => {
  it("uses the last edit even if the edited article is older", () => {
    const date = lastUpdated([
      { publishedTime: "2026-03-10" },
      { publishedTime: "2025-01-01", modifiedTime: "2026-04-04" },
      { publishedTime: "invalid" },
    ]);
    expect(date?.toISOString()).toBe("2026-04-04T00:00:00.000Z");
    expect(lastUpdated([])).toBeUndefined();
  });

  it("keeps the canonical and social card on the same page", () => {
    const meta = pageMetadata("/series", "Series", "Read in order.");
    expect(meta.alternates?.canonical).toBe("/series");
    expect(meta.openGraph?.url).toBe("/series");
    expect(meta.twitter?.title).toBe("Series · Bitlyst");
  });

  it("preserves markup in structured data without ending the script element", () => {
    const data = { headline: "What </script> means" };
    expect(jsonLd(data)).not.toContain("<");
    expect(JSON.parse(jsonLd(data))).toEqual(data);
  });
});

describe("Publication search", () => {
  it("distinguishes notes and articles with the same slug and matches alternate titles", () => {
    const docs = [
      { kind: "article" as const, slug: "demo", title: "Friday", seoTitle: "AI at work", content: "Short post" },
      { kind: "note" as const, slug: "demo", title: "AI at work", content: "Short note" },
    ];
    const results = searchDocs("AI at work", docs);
    expect(results.map((r) => r.kind)).toEqual(["note", "article"]);
    expect("content" in results[0]).toBe(false);
    expect(searchDocs("   ", docs)).toEqual([]);
  });
});
