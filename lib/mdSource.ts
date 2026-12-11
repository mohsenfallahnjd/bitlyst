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
};

/** DocMeta without the body — what list UIs (and client components) need. */
export type PostSummary = Omit<DocMeta, "content">;

export function toSummary({ content: _content, ...rest }: DocMeta): PostSummary {
  return rest;
}

const BLOG_DIR = path.join(process.cwd(), "docs");
const NEWS_DIR = path.join(process.cwd(), "docs", "news");
const DEFAULT_AUTHORS = [{ name: "Mohsen Fallahnejad", url: "https://themohsen.me", avatar: "/mohsen-pic.png" }];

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

export function loadDocBySlugFromDir(dir: string, slug: string): DocMeta | null {
  // only top-level files in the directory are published; rejects "_archive/x" and "../x"
  if (path.basename(slug) !== slug) {
    return null;
  }

  const file = ["md", "mdx"].map((ext) => path.join(dir, `${slug}.${ext}`)).find((f) => fs.existsSync(f));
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
  return loadDocBySlugFromDir(BLOG_DIR, slug);
}

/** Read all news briefs in docs/news/ */
export function loadNewsDocs(): DocMeta[] {
  return loadDocsFromDir(NEWS_DIR);
}

/** Load a single news brief by its slug */
export function loadNewsBySlug(slug: string): DocMeta | null {
  return loadDocBySlugFromDir(NEWS_DIR, slug);
}
