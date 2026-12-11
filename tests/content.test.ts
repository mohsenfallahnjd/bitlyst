import { afterAll, beforeAll, describe, expect, it, mock } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// `lib/tags.ts` imports `server-only`, which throws outside the Next.js server runtime.
mock.module("server-only", () => ({}));

import {
  type DocMeta,
  loadDocBySlugFromDir,
  loadDocsFromDir,
  loadMarkdownBySlug,
  loadMarkdownDocs,
  parseDoc,
} from "@/lib/mdSource";
import { getAllSeries, getSeries } from "@/lib/series";

const { default: sitemap } = await import("@/app/sitemap");
const { getAllTopics, getPostsByTopic, MIN_INDEXABLE_POSTS } = await import("@/lib/tags");

function makePost(overrides: Partial<DocMeta> & { slug: string }): DocMeta {
  return {
    title: overrides.slug,
    summary: "",
    publishedTime: "2026-01-01",
    modifiedTime: "2026-01-01",
    tags: [],
    authors: [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me" }],
    draft: false,
    content: "Sample body content.",
    readingTime: 1,
    ...overrides,
  };
}

describe("Markdown & frontmatter parsing", () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bitlyst-test-"));
    fs.writeFileSync(
      path.join(tmpDir, "published-older.mdx"),
      `---
title: "Older Post"
summary: "An older post."
publishedTime: "2026-01-10"
tags: ["JavaScript", "V8"]
level: "intermediate"
---
Hello world from an older post.
`
    );
    fs.writeFileSync(
      path.join(tmpDir, "published-newer.mdx"),
      `---
title: "Newer Post"
seoTitle: "Newer Post SEO"
summary: "A newer post."
publishedTime: "2026-02-15"
publishOrder: 2
tags: ["React"]
---
${"word ".repeat(400)}
`
    );
    fs.writeFileSync(
      path.join(tmpDir, "same-day-lower.mdx"),
      `---
title: "Same Day Lower"
publishedTime: "2026-02-15"
publishOrder: 1
---
Same day, lower publishOrder.
`
    );
    fs.writeFileSync(
      path.join(tmpDir, "draft-post.mdx"),
      `---
title: "Secret Draft"
publishedTime: "2026-03-01"
draft: true
---
Should never be published.
`
    );
    fs.mkdirSync(path.join(tmpDir, "_archive"));
    fs.writeFileSync(
      path.join(tmpDir, "_archive", "old.mdx"),
      `---
title: "Archived"
publishedTime: "2025-01-01"
---
Archived post.
`
    );
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("parses frontmatter fields and calculates reading time", () => {
    const doc = parseDoc(
      "sample",
      `---
title: "Sample Title"
seoTitle: "Sample SEO Title"
summary: "Short summary"
publishedTime: "2026-05-01"
modifiedTime: "2026-05-02"
tags: ["JavaScript", "Event Loop"]
level: "advanced"
series: "js-plot-twists"
seriesOrder: 3
---
${"word ".repeat(400)}
`
    );

    expect(doc.slug).toBe("sample");
    expect(doc.title).toBe("Sample Title");
    expect(doc.seoTitle).toBe("Sample SEO Title");
    expect(doc.summary).toBe("Short summary");
    expect(doc.publishedTime).toBe("2026-05-01");
    expect(doc.modifiedTime).toBe("2026-05-02");
    expect(doc.tags).toEqual(["JavaScript", "Event Loop"]);
    expect(doc.level).toBe("advanced");
    expect(doc.series).toBe("js-plot-twists");
    expect(doc.seriesOrder).toBe(3);
    expect(doc.readingTime).toBe(2);
    expect(doc.draft).toBe(false);
    expect(doc.repoUrl).toBeUndefined();
    expect(doc.demoUrl).toBeUndefined();
    expect(doc.references).toBeUndefined();
  });

  it("parses optional repoUrl, demoUrl, and references frontmatter fields", () => {
    const doc = parseDoc(
      "with-links",
      `---
title: "Investigation With Links"
publishedTime: "2026-06-01"
repoUrl: "https://github.com/mohsenfallahnjd/bitlyst"
demoUrl: "https://bitlyst.blog"
references:
  - label: "ECMA-262 Specification"
    url: "https://tc39.es/ecma262/"
  - label: "MDN Web Docs"
    url: "https://developer.mozilla.org/"
---
Body content.
`
    );

    expect(doc.repoUrl).toBe("https://github.com/mohsenfallahnjd/bitlyst");
    expect(doc.demoUrl).toBe("https://bitlyst.blog");
    expect(doc.references).toEqual([
      { label: "ECMA-262 Specification", url: "https://tc39.es/ecma262/" },
      { label: "MDN Web Docs", url: "https://developer.mozilla.org/" },
    ]);
  });

  it("filters out drafts and sorts by publishedTime desc, then publishOrder desc", () => {
    const docs = loadDocsFromDir(tmpDir);
    expect(docs.map((d) => d.slug)).toEqual(["published-newer", "same-day-lower", "published-older"]);
    expect(docs.some((d) => d.draft)).toBe(false);
  });

  it("rejects drafts, nested archive paths, and path traversal in loadDocBySlugFromDir", () => {
    expect(loadDocBySlugFromDir(tmpDir, "draft-post")).toBeNull();
    expect(loadDocBySlugFromDir(tmpDir, "_archive/old")).toBeNull();
    expect(loadDocBySlugFromDir(tmpDir, "../package")).toBeNull();
    expect(loadDocBySlugFromDir(tmpDir, "published-newer")?.title).toBe("Newer Post");
  });

  it("loads published site docs with valid slugs and no drafts", () => {
    const docs = loadMarkdownDocs();
    expect(docs.length).toBeGreaterThan(0);
    for (const doc of docs) {
      expect(doc.draft).toBe(false);
      expect(doc.slug).not.toContain("/");
      expect(doc.title.length).toBeGreaterThan(0);
    }
    const first = loadMarkdownBySlug(docs[0].slug);
    expect(first?.slug).toBe(docs[0].slug);
  });
});

describe("Series ordering", () => {
  it("orders parts ascending by seriesOrder within each series", () => {
    const fixtures: DocMeta[] = [
      makePost({ slug: "part-3", series: "js-plot-twists", seriesOrder: 3 }),
      makePost({ slug: "part-1", series: "js-plot-twists", seriesOrder: 1 }),
      makePost({ slug: "part-2", series: "js-plot-twists", seriesOrder: 2 }),
      makePost({ slug: "unrelated", tags: ["React"] }),
    ];

    const series = getSeries("js-plot-twists", fixtures);
    expect(series).toBeDefined();
    expect(series?.parts.map((p) => p.slug)).toEqual(["part-1", "part-2", "part-3"]);

    const all = getAllSeries(fixtures);
    expect(all.length).toBeGreaterThan(0);
  });
});

describe("Tag extraction & counts", () => {
  it("normalizes tag slugs, deduplicates per post, and sorts by count desc", () => {
    const fixtures: DocMeta[] = [
      makePost({ slug: "a", tags: ["Event Loop", "event-loop", "JavaScript"] }),
      makePost({ slug: "b", tags: ["JavaScript", "React"] }),
      makePost({ slug: "c", tags: ["JavaScript"] }),
    ];

    const topics = getAllTopics(fixtures);
    expect(topics[0]).toMatchObject({ slug: "javascript", count: 3 });
    expect(topics.find((t) => t.slug === "event-loop")?.count).toBe(1);
    expect(topics.find((t) => t.slug === "react")?.count).toBe(1);

    const jsPosts = getPostsByTopic("javascript", fixtures);
    expect(jsPosts.map((p) => p.slug)).toEqual(["a", "b", "c"]);
  });
});

describe("Sitemap & slug invariants", () => {
  it("produces unique valid URLs covering posts, series, and indexable topics", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.length).toBeGreaterThan(0);
    // No duplicate URLs
    expect(new Set(urls).size).toBe(urls.length);

    // Core static routes exist
    expect(urls).toContain("https://bitlyst.blog");
    expect(urls).toContain("https://bitlyst.blog/posts");
    expect(urls).toContain("https://bitlyst.blog/about");
    expect(urls).toContain("https://bitlyst.blog/series");

    // Every published post is in the sitemap
    const docs = loadMarkdownDocs();
    for (const doc of docs) {
      expect(urls).toContain(`https://bitlyst.blog/p/${doc.slug}`);
    }

    // Only topics with >= MIN_INDEXABLE_POSTS appear in the sitemap
    const topics = getAllTopics(docs);
    for (const topic of topics) {
      const topicUrl = `https://bitlyst.blog/tags/${topic.slug}`;
      if (topic.count >= MIN_INDEXABLE_POSTS) {
        expect(urls).toContain(topicUrl);
      } else {
        expect(urls).not.toContain(topicUrl);
      }
    }
  });
});
