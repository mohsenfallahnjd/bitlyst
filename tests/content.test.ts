import { afterAll, beforeAll, describe, expect, it, mock } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// `lib/tags.ts` imports `server-only`, which throws outside the Next.js server runtime.
mock.module("server-only", () => ({}));

import { getRelatedPosts } from "@/components/RelatedPosts";
import {
  type DocMeta,
  type LabMeta,
  loadDocBySlugFromDir,
  loadDocsFromDir,
  loadLabBySlugFromDir,
  loadLabDocs,
  loadLabDocsFromDir,
  loadMarkdownBySlug,
  loadMarkdownDocs,
  loadNoteBySlugFromDir,
  loadNoteDocs,
  loadNoteDocsFromDir,
  type NoteMeta,
  parseDoc,
  parseLabDoc,
  parseNoteDoc,
} from "@/lib/mdSource";
import { resolveRelationships, validateRelationships } from "@/lib/relationships";
import {
  getAllSeries,
  getSeries,
  resolveRelatedSeries,
  resolveSeriesPrerequisites,
  SERIES,
  type Series,
  validateSeriesConfig,
} from "@/lib/series";

const { default: sitemap } = await import("@/app/sitemap");
const { GET: getRss } = await import("@/app/rss.xml/route");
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

  it("resolves prerequisites and relatedSeries safely while skipping missing, duplicate, and self references", () => {
    const fixtures: DocMeta[] = [
      makePost({ slug: "prereq-1", title: "Prereq One" }),
      makePost({ slug: "prereq-draft", title: "Draft", draft: true }),
    ];

    const customSeries: Series = {
      name: "Test Series",
      description: "Desc",
      upcoming: [],
      mascot: { sprite: "twisty", name: "Twisty", bio: "Bio" },
      prerequisites: ["prereq-1", "prereq-1", "missing-slug", "prereq-draft"],
    };

    const resolvedPrereqs = resolveSeriesPrerequisites(customSeries, fixtures);
    expect(resolvedPrereqs.map((p) => p.slug)).toEqual(["prereq-1"]);

    const allSeries = getAllSeries(fixtures);
    const resolvedRelated = resolveRelatedSeries("js-plot-twists", allSeries);
    expect(resolvedRelated.map((s) => s.slug)).toEqual(["common-mistakes", "under-the-benchmark"]);
  });

  it("validates invalid difficulty, missing/duplicate prerequisites, and missing/duplicate/self relatedSeries", () => {
    const posts = [makePost({ slug: "valid-post" })];
    const invalidSeriesMap: Record<string, Series> = {
      "bad-series": {
        name: "Bad",
        description: "Desc",
        upcoming: [],
        mascot: { sprite: "twisty", name: "Twisty", bio: "Bio" },
        difficulty: "expert" as Series["difficulty"],
        prerequisites: ["valid-post", "valid-post", "missing-post"],
        relatedSeries: ["bad-series", "good-series", "good-series", "missing-series"],
      },
      "good-series": {
        name: "Good",
        description: "Desc",
        upcoming: [],
        mascot: { sprite: "scout", name: "Scout", bio: "Bio" },
      },
    };

    const errors = validateSeriesConfig(invalidSeriesMap, posts);
    expect(errors.length).toBe(6);
    expect(errors.some((e) => e.includes("invalid difficulty"))).toBe(true);
    expect(errors.some((e) => e.includes("duplicate prerequisite"))).toBe(true);
    expect(errors.some((e) => e.includes("unresolved prerequisite"))).toBe(true);
    expect(errors.some((e) => e.includes("references itself"))).toBe(true);
    expect(errors.some((e) => e.includes("duplicate relatedSeries"))).toBe(true);
    expect(errors.some((e) => e.includes("unresolved relatedSeries"))).toBe(true);
  });

  it("verifies live SERIES configuration has zero validation errors", () => {
    const errors = validateSeriesConfig(SERIES, loadMarkdownDocs());
    expect(errors).toEqual([]);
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

describe("Engineering Lab content model", () => {
  let labDir: string;

  beforeAll(() => {
    labDir = fs.mkdtempSync(path.join(os.tmpdir(), "bitlyst-lab-test-"));
    fs.writeFileSync(
      path.join(labDir, "active-exp.mdx"),
      `---
title: "Active Experiment"
summary: "Currently running benchmark."
category: "React Internals"
status: "active"
level: "advanced"
publishedTime: "2026-06-10"
tags: ["React", "Performance"]
repoUrl: "https://github.com/mohsenfallahnjd/bitlyst"
demoUrl: "https://bitlyst.blog"
relatedPosts: ["react-fiber-explained"]
references:
  - label: "React Docs"
    url: "https://react.dev"
---
${"word ".repeat(200)}
`
    );
    fs.writeFileSync(
      path.join(labDir, "completed-exp.mdx"),
      `---
title: "Completed Experiment"
publishedTime: "2026-05-01"
status: "completed"
---
Completed body.
`
    );
    fs.writeFileSync(
      path.join(labDir, "archived-exp.mdx"),
      `---
title: "Archived Experiment"
publishedTime: "2025-01-01"
status: "archived"
---
Archived body.
`
    );
    fs.writeFileSync(
      path.join(labDir, "draft-exp.mdx"),
      `---
title: "Draft Experiment"
publishedTime: "2026-07-01"
status: "active"
draft: true
---
Draft body.
`
    );
  });

  afterAll(() => {
    fs.rmSync(labDir, { recursive: true, force: true });
  });

  it("parses typed Lab fields, derives readingTime, and defaults invalid/missing status to completed", () => {
    const valid = parseLabDoc(
      "test-exp",
      `---
title: "Test Exp"
category: "V8"
status: "active"
level: "intermediate"
publishedTime: "2026-06-01"
repoUrl: "https://github.com/mohsenfallahnjd/bitlyst"
relatedPosts: ["javascript-event-loop"]
---
${"word ".repeat(400)}
`
    );
    expect(valid.status).toBe("active");
    expect(valid.category).toBe("V8");
    expect(valid.level).toBe("intermediate");
    expect(valid.repoUrl).toBe("https://github.com/mohsenfallahnjd/bitlyst");
    expect(valid.relatedPosts).toEqual(["javascript-event-loop"]);
    expect(valid.readingTime).toBe(2);

    const defaulted = parseLabDoc(
      "no-status",
      `---
title: "No Status"
status: "unknown-value"
---
Short body.
`
    );
    expect(defaulted.status).toBe("completed");
  });

  it("excludes drafts and archived experiments from default listing, but allows includeArchived", () => {
    const defaultList = loadLabDocsFromDir(labDir);
    expect(defaultList.map((e) => e.slug)).toEqual(["active-exp", "completed-exp"]);

    const withArchived = loadLabDocsFromDir(labDir, { includeArchived: true });
    expect(withArchived.map((e) => e.slug)).toEqual(["active-exp", "completed-exp", "archived-exp"]);
  });

  it("keeps archived experiments accessible by slug while rejecting drafts and path traversal", () => {
    expect(loadLabBySlugFromDir(labDir, "archived-exp")?.status).toBe("archived");
    expect(loadLabBySlugFromDir(labDir, "draft-exp")).toBeNull();
    expect(loadLabBySlugFromDir(labDir, "../package")).toBeNull();
    expect(loadLabBySlugFromDir(labDir, "_archive/old")).toBeNull();
  });

  it("verifies any published Lab relatedPosts resolve to existing articles", () => {
    const publishedLab = loadLabDocs({ includeArchived: true });
    for (const exp of publishedLab) {
      for (const postSlug of exp.relatedPosts ?? []) {
        expect(loadMarkdownBySlug(postSlug)).not.toBeNull();
      }
    }
  });
});

describe("Engineering Notes content model", () => {
  let notesDir: string;

  beforeAll(() => {
    notesDir = fs.mkdtempSync(path.join(os.tmpdir(), "bitlyst-notes-test-"));
    fs.writeFileSync(
      path.join(notesDir, "older-note.mdx"),
      `---
title: "Older Note"
summary: "An earlier observation."
category: "JavaScript"
publishedTime: "2026-04-01"
tags: ["JavaScript"]
---
Short observation.
`
    );
    fs.writeFileSync(
      path.join(notesDir, "newer-note.mdx"),
      `---
title: "Newer Note"
summary: "A more recent observation."
category: "Browser Internals"
publishedTime: "2026-06-15"
publishOrder: 2
tags: ["Event Loop", "Browser"]
relatedPosts: ["javascript-event-loop"]
references:
  - label: "HTML Living Standard"
    url: "https://html.spec.whatwg.org/"
---
${"word ".repeat(200)}
`
    );
    fs.writeFileSync(
      path.join(notesDir, "same-day-note.mdx"),
      `---
title: "Same Day Note"
publishedTime: "2026-06-15"
publishOrder: 1
---
Same day, lower publishOrder.
`
    );
    fs.writeFileSync(
      path.join(notesDir, "draft-note.mdx"),
      `---
title: "Draft Note"
publishedTime: "2026-07-01"
draft: true
---
Should be excluded.
`
    );
  });

  afterAll(() => {
    fs.rmSync(notesDir, { recursive: true, force: true });
  });

  it("parses frontmatter fields, optional metadata, and derives readingTime", () => {
    const note = parseNoteDoc(
      "microtask-note",
      `---
title: "Microtasks Before rAF"
summary: "Microtasks drain before rendering."
category: "Browser Internals"
publishedTime: "2026-06-10"
modifiedTime: "2026-06-11"
tags: ["JavaScript", "Event Loop"]
relatedPosts: ["javascript-event-loop"]
references:
  - label: "MDN Microtasks"
    url: "https://developer.mozilla.org/"
---
${"word ".repeat(200)}
`
    );

    expect(note.slug).toBe("microtask-note");
    expect(note.title).toBe("Microtasks Before rAF");
    expect(note.category).toBe("Browser Internals");
    expect(note.modifiedTime).toBe("2026-06-11");
    expect(note.tags).toEqual(["JavaScript", "Event Loop"]);
    expect(note.relatedPosts).toEqual(["javascript-event-loop"]);
    expect(note.references).toEqual([{ label: "MDN Microtasks", url: "https://developer.mozilla.org/" }]);
    expect(note.readingTime).toBe(1);
    expect(note.draft).toBe(false);
  });

  it("filters drafts and sorts notes by publishedTime desc, then publishOrder desc", () => {
    const notes = loadNoteDocsFromDir(notesDir);
    expect(notes.map((n) => n.slug)).toEqual(["newer-note", "same-day-note", "older-note"]);
  });

  it("rejects drafts and path traversal in loadNoteBySlugFromDir", () => {
    expect(loadNoteBySlugFromDir(notesDir, "draft-note")).toBeNull();
    expect(loadNoteBySlugFromDir(notesDir, "../package")).toBeNull();
    expect(loadNoteBySlugFromDir(notesDir, "_archive/old")).toBeNull();
    expect(loadNoteBySlugFromDir(notesDir, "newer-note")?.title).toBe("Newer Note");
  });

  it("verifies any published Note relatedPosts resolve to existing articles and RSS emits valid XML", async () => {
    const publishedNotes = loadNoteDocs();
    for (const note of publishedNotes) {
      for (const postSlug of note.relatedPosts ?? []) {
        expect(loadMarkdownBySlug(postSlug)).not.toBeNull();
      }
    }

    const res = await getRss();
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain("Engineering beyond the surface.");
  });
});

function makeLab(overrides: Partial<LabMeta> & { slug: string }): LabMeta {
  return {
    title: overrides.slug,
    summary: "",
    status: "completed",
    publishedTime: "2026-01-01",
    modifiedTime: "2026-01-01",
    tags: [],
    authors: [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me" }],
    draft: false,
    content: "Lab body.",
    readingTime: 1,
    ...overrides,
  };
}

function makeNote(overrides: Partial<NoteMeta> & { slug: string }): NoteMeta {
  return {
    title: overrides.slug,
    summary: "",
    publishedTime: "2026-01-01",
    modifiedTime: "2026-01-01",
    tags: [],
    authors: [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me" }],
    draft: false,
    content: "Note body.",
    readingTime: 1,
    ...overrides,
  };
}

describe("Cross-content relationships", () => {
  it("resolves forward relationships in authored order across all content types", () => {
    const collections = {
      posts: [
        makePost({ slug: "p1", relatedPosts: ["p3", "p2"], relatedLab: ["l1"], relatedNotes: ["n1"] }),
        makePost({ slug: "p2" }),
        makePost({ slug: "p3" }),
      ],
      lab: [makeLab({ slug: "l1" })],
      notes: [makeNote({ slug: "n1" })],
    };

    const res = resolveRelationships({ kind: "post", slug: "p1" }, collections);
    expect(res.posts.map((i) => i.slug)).toEqual(["p3", "p2"]);
    expect(res.lab.map((i) => i.href)).toEqual(["/lab/l1"]);
    expect(res.notes.map((i) => i.href)).toEqual(["/notes/n1"]);
  });

  it("appends bidirectional reverse references sorted by publishedTime desc and deduplicates mutual links", () => {
    const collections = {
      posts: [makePost({ slug: "p1", relatedLab: ["l-explicit"] })],
      lab: [
        makeLab({ slug: "l-explicit", publishedTime: "2026-01-01", relatedPosts: ["p1"] }),
        makeLab({ slug: "l-older", publishedTime: "2026-02-01", relatedPosts: ["p1"] }),
        makeLab({ slug: "l-newer", publishedTime: "2026-05-01", relatedPosts: ["p1"] }),
      ],
      notes: [makeNote({ slug: "n-rev", publishedTime: "2026-06-01", relatedPosts: ["p1"] })],
    };

    const res = resolveRelationships({ kind: "post", slug: "p1" }, collections);
    // Explicit first, then reverse sorted newest-first, with mutual link deduplicated
    expect(res.lab.map((i) => i.slug)).toEqual(["l-explicit", "l-newer", "l-older"]);
    expect(res.notes.map((i) => i.slug)).toEqual(["n-rev"]);
  });

  it("prevents self-references, skips missing/draft slugs, and excludes archived Lab experiments", () => {
    const collections = {
      posts: [
        makePost({
          slug: "p1",
          relatedPosts: ["p1", "missing-post", "draft-post"],
          relatedLab: ["archived-lab", "active-lab"],
          relatedNotes: ["draft-note"],
        }),
        makePost({ slug: "draft-post", draft: true }),
      ],
      lab: [
        makeLab({ slug: "archived-lab", status: "archived", relatedPosts: ["p1"] }),
        makeLab({ slug: "active-lab", status: "active" }),
      ],
      notes: [makeNote({ slug: "draft-note", draft: true, relatedPosts: ["p1"] })],
    };

    const res = resolveRelationships({ kind: "post", slug: "p1" }, collections);
    expect(res.posts).toEqual([]);
    expect(res.lab.map((i) => i.slug)).toEqual(["active-lab"]);
    expect(res.notes).toEqual([]);
  });

  it("strictly validates missing, draft, archived, self, and duplicate relationship slugs", () => {
    const collections = {
      posts: [
        makePost({
          slug: "p1",
          relatedPosts: ["p1", "p2", "p2", "missing", "draft-p"],
          relatedLab: ["archived-l"],
        }),
        makePost({ slug: "p2" }),
        makePost({ slug: "draft-p", draft: true }),
      ],
      lab: [makeLab({ slug: "archived-l", status: "archived" })],
      notes: [],
    };

    const errors = validateRelationships(collections);
    expect(errors.length).toBe(5);
    expect(errors.some((e) => e.includes("references itself"))).toBe(true);
    expect(errors.some((e) => e.includes("duplicate"))).toBe(true);
    expect(errors.some((e) => e.includes('"missing"'))).toBe(true);
    expect(errors.some((e) => e.includes('"draft-p"'))).toBe(true);
    expect(errors.some((e) => e.includes('"archived-l"'))).toBe(true);
  });

  it("excludes explicit RelatedContent articles from Read next recommendations", () => {
    const current = makePost({ slug: "p1", tags: ["React", "JavaScript"] });
    const all = [
      current,
      makePost({ slug: "p2", tags: ["React", "JavaScript"] }),
      makePost({ slug: "p3", tags: ["React"] }),
    ];

    const withoutExclude = getRelatedPosts(current, all);
    expect(withoutExclude.map((p) => p.slug)).toEqual(["p2", "p3"]);

    const withExclude = getRelatedPosts(current, all, { excludeSlugs: ["p2"] });
    expect(withExclude.map((p) => p.slug)).toEqual(["p3"]);
  });

  it("verifies live published content has zero relationship integrity errors", () => {
    const errors = validateRelationships({
      posts: loadMarkdownDocs(),
      lab: loadLabDocs({ includeArchived: true }),
      notes: loadNoteDocs(),
    });
    expect(errors).toEqual([]);
  });
});
