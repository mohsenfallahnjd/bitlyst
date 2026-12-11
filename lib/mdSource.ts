import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type DocMeta = {
  slug: string;
  title: string;
  /** search-result and share title when the on-page title is a story hook without the searched phrase */
  seoTitle?: string;
  summary?: string;
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  content: string;
  authors: { name: string; url: string; avatar?: string }[];
  draft?: boolean;
  readingTime?: number;
  level?: "beginner" | "intermediate" | "advanced";
  /** key from lib/series.ts */
  series?: string;
  /** part number inside the series */
  seriesOrder?: number;
  /** position among posts with the same publish date; higher shows first (default 0) */
  publishOrder?: number;
  /** main image shown under the post header, on cards and as the share image; a path under public/ */
  cover?: string;
  /** caption for the cover (credit or a point the image can't make) */
  coverAlt?: string;
  /** newsletters/sites that featured the post, shown as a badge on the post and listed on /about */
  featuredIn?: { name: string; url: string }[];
  /** official source links for news briefs (release posts, RFCs, changelogs) */
  sources?: { label: string; url: string }[];
  /** optional GitHub repository URL for reproducible code or benchmarks */
  repoUrl?: string;
  /** optional live demo URL */
  demoUrl?: string;
  /** optional external references (specs, docs, papers, source code) */
  references?: { label: string; url: string }[];
  /** optional explicit cross-content relationships */
  relatedPosts?: string[];
  relatedLab?: string[];
  relatedNotes?: string[];
};

export type LabStatus = "active" | "completed" | "archived";

/** Frontmatter fields for Engineering Lab entries (docs/lab/*.mdx). */
export type LabFrontmatter = {
  slug: string;
  title: string;
  seoTitle?: string;
  summary?: string;
  category?: string;
  status: LabStatus;
  level?: "beginner" | "intermediate" | "advanced";
  publishedTime?: string;
  modifiedTime?: string;
  publishOrder?: number;
  cover?: string;
  coverAlt?: string;
  tags?: string[];
  authors: { name: string; url: string; avatar?: string }[];
  draft?: boolean;
  repoUrl?: string;
  demoUrl?: string;
  /** Slugs of related evergreen articles in docs/ */
  relatedPosts?: string[];
  /** Slugs of related Engineering Lab experiments in docs/lab/ */
  relatedLab?: string[];
  /** Slugs of related Engineering Notes in docs/notes/ */
  relatedNotes?: string[];
  references?: { label: string; url: string }[];
};

/** Lab entry with derived runtime properties (`content`, `readingTime`). */
export type LabMeta = LabFrontmatter & {
  content: string;
  readingTime: number;
};

/** Frontmatter fields for Engineering Notes (docs/notes/*.mdx). */
export type NoteFrontmatter = {
  slug: string;
  title: string;
  summary?: string;
  category?: string;
  publishedTime?: string;
  modifiedTime?: string;
  publishOrder?: number;
  cover?: string;
  coverAlt?: string;
  tags?: string[];
  authors: { name: string; url: string; avatar?: string }[];
  draft?: boolean;
  /** Slugs of related evergreen articles in docs/ */
  relatedPosts?: string[];
  /** Slugs of related Engineering Lab experiments in docs/lab/ */
  relatedLab?: string[];
  /** Slugs of related Engineering Notes in docs/notes/ */
  relatedNotes?: string[];
  references?: { label: string; url: string }[];
};

/** Engineering Note with derived runtime properties (`content`, `readingTime`). */
export type NoteMeta = NoteFrontmatter & {
  content: string;
  readingTime: number;
};

/** DocMeta without the body — what list UIs (and client components) need. */
export type PostSummary = Omit<DocMeta, "content">;

export function toSummary({ content: _content, ...rest }: DocMeta): PostSummary {
  return rest;
}

const BLOG_DIR = path.join(process.cwd(), "docs");
const NEWS_DIR = path.join(process.cwd(), "docs", "news");
const LAB_DIR = path.join(process.cwd(), "docs", "lab");
const NOTES_DIR = path.join(process.cwd(), "docs", "notes");
const DEFAULT_AUTHORS = [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me", avatar: "/mohsen-pic.png" }];
const VALID_LAB_STATUSES = new Set<LabStatus>(["active", "completed", "archived"]);

function calcReadingTime(content: string): number {
  const words = content
    .replace(/[#*`\[\]<>]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function parseDoc(slug: string, src: string): DocMeta {
  const { data, content } = matter(src);
  return {
    slug,
    title: data.title ?? slug,
    seoTitle: (data.seoTitle as string | undefined) ?? undefined,
    summary: data.summary ?? "",
    publishedTime: data.publishedTime ?? "",
    modifiedTime: data.modifiedTime ?? data.publishedTime ?? "",
    tags: (data.tags as string[] | undefined) ?? [],
    authors: (data.authors as { name: string; url: string; avatar?: string }[] | undefined) ?? DEFAULT_AUTHORS,
    draft: data.draft ?? false,
    content,
    readingTime: calcReadingTime(content),
    level: (data.level as DocMeta["level"]) ?? undefined,
    series: (data.series as string | undefined) ?? undefined,
    seriesOrder: (data.seriesOrder as number | undefined) ?? undefined,
    publishOrder: (data.publishOrder as number | undefined) ?? undefined,
    cover: (data.cover as string | undefined) ?? undefined,
    coverAlt: (data.coverAlt as string | undefined) ?? undefined,
    featuredIn: (data.featuredIn as DocMeta["featuredIn"]) ?? undefined,
    sources: (data.sources as DocMeta["sources"]) ?? undefined,
    repoUrl: (data.repoUrl as string | undefined) ?? undefined,
    demoUrl: (data.demoUrl as string | undefined) ?? undefined,
    references: (data.references as DocMeta["references"]) ?? undefined,
    relatedPosts: Array.isArray(data.relatedPosts) ? (data.relatedPosts as string[]) : undefined,
    relatedLab: Array.isArray(data.relatedLab) ? (data.relatedLab as string[]) : undefined,
    relatedNotes: Array.isArray(data.relatedNotes) ? (data.relatedNotes as string[]) : undefined,
  };
}

export function loadDocsFromDir(dir: string): DocMeta[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const entries = fs.readdirSync(dir);
  return entries
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"))
    .map((file) => {
      const slug = file.replace(/\.(md|mdx)$/, "");
      const src = fs.readFileSync(path.join(dir, file), "utf8");
      return parseDoc(slug, src);
    })
    .filter((p) => !p.draft)
    .sort(
      (a, b) =>
        new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime() ||
        (b.publishOrder ?? 0) - (a.publishOrder ?? 0) ||
        a.slug.localeCompare(b.slug)
    );
}

/** Slug lookup scoped to `docs/` so the server trace does not include the whole project. */
function readContentFile(area: "posts" | "news" | "lab" | "notes", slug: string): string | null {
  if (path.basename(slug) !== slug) {
    return null;
  }
  const file = ["md", "mdx"]
    .map((ext) => {
      const name = `${slug}.${ext}`;
      if (area === "news") {
        return path.join(process.cwd(), "docs", "news", name);
      }
      if (area === "lab") {
        return path.join(process.cwd(), "docs", "lab", name);
      }
      if (area === "notes") {
        return path.join(process.cwd(), "docs", "notes", name);
      }
      return path.join(process.cwd(), "docs", name);
    })
    .find((f) => fs.existsSync(f));
  return file ? fs.readFileSync(file, "utf8") : null;
}

export function loadDocBySlugFromDir(dir: string, slug: string): DocMeta | null {
  // only top-level files in the directory are published; rejects "_archive/x" and "../x"
  if (path.basename(slug) !== slug) {
    return null;
  }

  const file = ["md", "mdx"]
    .map((ext) => path.join(/*turbopackIgnore: true*/ dir, `${slug}.${ext}`))
    .find((f) => fs.existsSync(f));
  if (!file) {
    return null;
  }

  const src = fs.readFileSync(file, "utf8");
  const doc = parseDoc(slug, src);
  return doc.draft ? null : doc;
}

/** Read all evergreen Markdown posts in docs/ */
export function loadMarkdownDocs(): DocMeta[] {
  return loadDocsFromDir(BLOG_DIR);
}

/** Load a single evergreen post by its slug */
export function loadMarkdownBySlug(slug: string): DocMeta | null {
  const src = readContentFile("posts", slug);
  if (!src) {
    return null;
  }
  const doc = parseDoc(slug, src);
  return doc.draft ? null : doc;
}

/** Read all news briefs in docs/news/ */
export function loadNewsDocs(): DocMeta[] {
  return loadDocsFromDir(NEWS_DIR);
}

/** Load a single news brief by its slug */
export function loadNewsBySlug(slug: string): DocMeta | null {
  const src = readContentFile("news", slug);
  if (!src) {
    return null;
  }
  const doc = parseDoc(slug, src);
  return doc.draft ? null : doc;
}

export function parseLabDoc(slug: string, src: string): LabMeta {
  const { data, content } = matter(src);
  const rawStatus = data.status as LabStatus | undefined;
  const status: LabStatus = rawStatus && VALID_LAB_STATUSES.has(rawStatus) ? rawStatus : "completed";
  return {
    slug,
    title: data.title ?? slug,
    seoTitle: (data.seoTitle as string | undefined) ?? undefined,
    summary: data.summary ?? "",
    category: (data.category as string | undefined) ?? undefined,
    status,
    level: (data.level as LabFrontmatter["level"]) ?? undefined,
    publishedTime: data.publishedTime ?? "",
    modifiedTime: data.modifiedTime ?? data.publishedTime ?? "",
    publishOrder: (data.publishOrder as number | undefined) ?? undefined,
    cover: (data.cover as string | undefined) ?? undefined,
    coverAlt: (data.coverAlt as string | undefined) ?? undefined,
    tags: (data.tags as string[] | undefined) ?? [],
    authors: (data.authors as { name: string; url: string; avatar?: string }[] | undefined) ?? DEFAULT_AUTHORS,
    draft: data.draft ?? false,
    repoUrl: (data.repoUrl as string | undefined) ?? undefined,
    demoUrl: (data.demoUrl as string | undefined) ?? undefined,
    relatedPosts: Array.isArray(data.relatedPosts) ? (data.relatedPosts as string[]) : undefined,
    relatedLab: Array.isArray(data.relatedLab) ? (data.relatedLab as string[]) : undefined,
    relatedNotes: Array.isArray(data.relatedNotes) ? (data.relatedNotes as string[]) : undefined,
    references: (data.references as LabFrontmatter["references"]) ?? undefined,
    content,
    readingTime: calcReadingTime(content),
  };
}

export function loadLabDocsFromDir(dir: string, options?: { includeArchived?: boolean }): LabMeta[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const includeArchived = options?.includeArchived ?? false;
  const entries = fs.readdirSync(dir);
  return entries
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"))
    .map((file) => {
      const slug = file.replace(/\.(md|mdx)$/, "");
      const src = fs.readFileSync(path.join(dir, file), "utf8");
      return parseLabDoc(slug, src);
    })
    .filter((p) => !p.draft && (includeArchived || p.status !== "archived"))
    .sort(
      (a, b) =>
        new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime() ||
        (b.publishOrder ?? 0) - (a.publishOrder ?? 0) ||
        a.slug.localeCompare(b.slug)
    );
}

export function loadLabBySlugFromDir(dir: string, slug: string): LabMeta | null {
  if (path.basename(slug) !== slug) {
    return null;
  }
  const file = ["md", "mdx"]
    .map((ext) => path.join(/*turbopackIgnore: true*/ dir, `${slug}.${ext}`))
    .find((f) => fs.existsSync(f));
  if (!file) {
    return null;
  }
  const src = fs.readFileSync(file, "utf8");
  const doc = parseLabDoc(slug, src);
  return doc.draft ? null : doc;
}

/** Read published Engineering Lab experiments in docs/lab/ (excludes archived by default). */
export function loadLabDocs(options?: { includeArchived?: boolean }): LabMeta[] {
  return loadLabDocsFromDir(LAB_DIR, options);
}

/** Load a single Engineering Lab experiment by slug (archived entries remain accessible). */
export function loadLabBySlug(slug: string): LabMeta | null {
  const src = readContentFile("lab", slug);
  if (!src) {
    return null;
  }
  const doc = parseLabDoc(slug, src);
  return doc.draft ? null : doc;
}

export function parseNoteDoc(slug: string, src: string): NoteMeta {
  const { data, content } = matter(src);
  return {
    slug,
    title: data.title ?? slug,
    summary: data.summary ?? "",
    category: (data.category as string | undefined) ?? undefined,
    publishedTime: data.publishedTime ?? "",
    modifiedTime: data.modifiedTime ?? data.publishedTime ?? "",
    publishOrder: (data.publishOrder as number | undefined) ?? undefined,
    cover: (data.cover as string | undefined) ?? undefined,
    coverAlt: (data.coverAlt as string | undefined) ?? undefined,
    tags: (data.tags as string[] | undefined) ?? [],
    authors: (data.authors as { name: string; url: string; avatar?: string }[] | undefined) ?? DEFAULT_AUTHORS,
    draft: data.draft ?? false,
    relatedPosts: Array.isArray(data.relatedPosts) ? (data.relatedPosts as string[]) : undefined,
    relatedLab: Array.isArray(data.relatedLab) ? (data.relatedLab as string[]) : undefined,
    relatedNotes: Array.isArray(data.relatedNotes) ? (data.relatedNotes as string[]) : undefined,
    references: (data.references as NoteFrontmatter["references"]) ?? undefined,
    content,
    readingTime: calcReadingTime(content),
  };
}

export function loadNoteDocsFromDir(dir: string): NoteMeta[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const entries = fs.readdirSync(dir);
  return entries
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"))
    .map((file) => {
      const slug = file.replace(/\.(md|mdx)$/, "");
      const src = fs.readFileSync(path.join(dir, file), "utf8");
      return parseNoteDoc(slug, src);
    })
    .filter((p) => !p.draft)
    .sort(
      (a, b) =>
        new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime() ||
        (b.publishOrder ?? 0) - (a.publishOrder ?? 0) ||
        a.slug.localeCompare(b.slug)
    );
}

export function loadNoteBySlugFromDir(dir: string, slug: string): NoteMeta | null {
  if (path.basename(slug) !== slug) {
    return null;
  }
  const file = ["md", "mdx"]
    .map((ext) => path.join(/*turbopackIgnore: true*/ dir, `${slug}.${ext}`))
    .find((f) => fs.existsSync(f));
  if (!file) {
    return null;
  }
  const src = fs.readFileSync(file, "utf8");
  const doc = parseNoteDoc(slug, src);
  return doc.draft ? null : doc;
}

/** Read all published Engineering Notes in docs/notes/ */
export function loadNoteDocs(): NoteMeta[] {
  return loadNoteDocsFromDir(NOTES_DIR);
}

/** Load a single Engineering Note by slug */
export function loadNoteBySlug(slug: string): NoteMeta | null {
  const src = readContentFile("notes", slug);
  if (!src) {
    return null;
  }
  const doc = parseNoteDoc(slug, src);
  return doc.draft ? null : doc;
}
