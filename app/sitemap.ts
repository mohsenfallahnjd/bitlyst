import type { MetadataRoute } from "next";
import { loadLabDocs, loadMarkdownDocs, loadNewsDocs, loadNoteDocs } from "@/lib/mdSource";
import { getAllSeries } from "@/lib/series";
import { getAllTopics, getPostsByTopic, MIN_INDEXABLE_POSTS } from "@/lib/tags";

const site = "https://bitlyst.blog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = loadMarkdownDocs();
  const news = loadNewsDocs();
  const lab = loadLabDocs();
  const notes = loadNoteDocs();
  const latest = posts[0]?.modifiedTime || posts[0]?.publishedTime;
  const lastPost = latest ? new Date(latest) : new Date();
  const latestNews = news[0]?.modifiedTime || news[0]?.publishedTime;
  const lastNews = latestNews ? new Date(latestNews) : lastPost;
  const latestLab = lab[0]?.modifiedTime || lab[0]?.publishedTime;
  const lastLab = latestLab ? new Date(latestLab) : lastPost;
  const latestNote = notes[0]?.modifiedTime || notes[0]?.publishedTime;
  const lastNote = latestNote ? new Date(latestNote) : lastPost;

  const base: MetadataRoute.Sitemap = [
    { url: site, lastModified: lastPost, changeFrequency: "daily", priority: 1 },
    { url: `${site}/posts`, lastModified: lastPost, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/news`, lastModified: lastNews, changeFrequency: "daily", priority: 0.8 },
    { url: `${site}/tags`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.6 },
    { url: `${site}/series`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/links`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${site}/llms.txt`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site}/llms-full.txt`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.4 },
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${site}/p/${p.slug}`,
    lastModified: new Date(p.modifiedTime || p.publishedTime || Date.now()),
    changeFrequency: "monthly",
    priority: 0.8,
    images: [p.cover ? new URL(p.cover, site).href : `${site}/og?slug=${p.slug}`],
  }));

  // only topics with enough posts — single-post topic pages are noindex
  const topicEntries: MetadataRoute.Sitemap = getAllTopics(posts)
    .filter((t) => t.count >= MIN_INDEXABLE_POSTS)
    .map((t) => {
      const newest = getPostsByTopic(t.slug, posts)[0];
      return {
        url: `${site}/tags/${t.slug}`,
        lastModified: new Date(newest?.modifiedTime || newest?.publishedTime || Date.now()),
        changeFrequency: "weekly",
        priority: 0.6,
      };
    });

  // series with at least one published part (empty ones are noindex)
  const seriesEntries: MetadataRoute.Sitemap = getAllSeries(posts)
    .filter((s) => s.parts.length > 0)
    .map((s) => {
      const newest = [...s.parts].sort((a, b) => (b.publishedTime ?? "").localeCompare(a.publishedTime ?? ""))[0];
      return {
        url: `${site}/series/${s.slug}`,
        lastModified: new Date(newest.modifiedTime || newest.publishedTime || Date.now()),
        changeFrequency: "weekly",
        priority: 0.7,
      };
    });

  const newsEntries: MetadataRoute.Sitemap = news.map((n) => ({
    url: `${site}/news/${n.slug}`,
    lastModified: new Date(n.modifiedTime || n.publishedTime || Date.now()),
    changeFrequency: "monthly",
    priority: 0.7,
    images: [n.cover ? new URL(n.cover, site).href : `${site}/og?kind=news&slug=${n.slug}`],
  }));

  // Only index /lab and its entries once at least one active/completed experiment is published
  const labEntries: MetadataRoute.Sitemap =
    lab.length > 0
      ? [
          { url: `${site}/lab`, lastModified: lastLab, changeFrequency: "weekly", priority: 0.8 },
          ...lab.map((exp) => ({
            url: `${site}/lab/${exp.slug}`,
            lastModified: new Date(exp.modifiedTime || exp.publishedTime || Date.now()),
            changeFrequency: "monthly" as const,
            priority: 0.8,
            ...(exp.cover ? { images: [new URL(exp.cover, site).href] } : {}),
          })),
        ]
      : [];

  // Only index /notes and its entries once at least one note is published
  const noteEntries: MetadataRoute.Sitemap =
    notes.length > 0
      ? [
          { url: `${site}/notes`, lastModified: lastNote, changeFrequency: "weekly", priority: 0.7 },
          ...notes.map((note) => ({
            url: `${site}/notes/${note.slug}`,
            lastModified: new Date(note.modifiedTime || note.publishedTime || Date.now()),
            changeFrequency: "monthly" as const,
            priority: 0.7,
            images: [note.cover ? new URL(note.cover, site).href : `${site}/og?kind=note&slug=${note.slug}`],
          })),
        ]
      : [];

  return [...base, ...postEntries, ...newsEntries, ...labEntries, ...noteEntries, ...topicEntries, ...seriesEntries];
}
