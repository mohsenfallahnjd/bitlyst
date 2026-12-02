import type { MetadataRoute } from "next";
import { loadMarkdownDocs, loadNewsDocs } from "@/lib/mdSource";
import { getAllSeries } from "@/lib/series";
import { getAllTopics, getPostsByTopic, MIN_INDEXABLE_POSTS } from "@/lib/tags";

const site = "https://bitlyst.blog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = loadMarkdownDocs();
  const news = loadNewsDocs();
  const latest = posts[0]?.modifiedTime || posts[0]?.publishedTime;
  const lastPost = latest ? new Date(latest) : new Date();
  const latestNews = news[0]?.modifiedTime || news[0]?.publishedTime;
  const lastNews = latestNews ? new Date(latestNews) : lastPost;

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
  }));

  return [...base, ...postEntries, ...newsEntries, ...topicEntries, ...seriesEntries];
}
