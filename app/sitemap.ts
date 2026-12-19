import type { MetadataRoute } from "next";
import { loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import { lastUpdated, site } from "@/lib/publication";
import { getAllSeries } from "@/lib/series";
import { getAllTopics, getPostsByTopic, MIN_INDEXABLE_POSTS } from "@/lib/tags";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = loadMarkdownDocs();
  const notes = loadNoteDocs();
  const lastPost = lastUpdated(posts);
  const lastNote = lastUpdated(notes);
  const lastContent = lastUpdated([...posts, ...notes]);

  const base: MetadataRoute.Sitemap = [
    { url: site, lastModified: lastContent, changeFrequency: "daily", priority: 1 },
    { url: `${site}/posts`, lastModified: lastPost, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/tags`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.6 },
    { url: `${site}/series`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/links`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${site}/llms.txt`, lastModified: lastContent, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site}/llms-full.txt`, lastModified: lastContent, changeFrequency: "weekly", priority: 0.4 },
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${site}/p/${p.slug}`,
    lastModified: lastUpdated([p]),
    changeFrequency: "monthly",
    priority: 0.8,
    images: [p.cover ? new URL(p.cover, site).href : `${site}/og?slug=${p.slug}`],
  }));

  // only topics with enough posts — single-post topic pages are noindex
  const topicEntries: MetadataRoute.Sitemap = getAllTopics(posts)
    .filter((t) => t.count >= MIN_INDEXABLE_POSTS)
    .map((t) => {
      return {
        url: `${site}/tags/${t.slug}`,
        lastModified: lastUpdated(getPostsByTopic(t.slug, posts)),
        changeFrequency: "weekly",
        priority: 0.6,
      };
    });

  // series with at least one published part (empty ones are noindex)
  const seriesEntries: MetadataRoute.Sitemap = getAllSeries(posts)
    .filter((s) => s.parts.length > 0)
    .map((s) => {
      return {
        url: `${site}/series/${s.slug}`,
        lastModified: lastUpdated(s.parts),
        changeFrequency: "weekly",
        priority: 0.7,
      };
    });

  // Only index /notes and its entries once at least one note is published
  const noteEntries: MetadataRoute.Sitemap =
    notes.length > 0
      ? [
          { url: `${site}/notes`, lastModified: lastNote, changeFrequency: "weekly", priority: 0.7 },
          ...notes.map((note) => ({
            url: `${site}/notes/${note.slug}`,
            lastModified: lastUpdated([note]),
            changeFrequency: "monthly" as const,
            priority: 0.7,
            images: [note.cover ? new URL(note.cover, site).href : `${site}/og?kind=note&slug=${note.slug}`],
          })),
        ]
      : [];

  return [...base, ...postEntries, ...noteEntries, ...topicEntries, ...seriesEntries];
}
