"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import PostCard from "@/components/PostCard";
import type { PostSummary } from "@/lib/mdSource";
import { readingPosition, useReader } from "@/lib/reader";
import { useStats } from "@/lib/useStats";

function getYear(publishedTime?: string) {
  if (!publishedTime) {
    return "Unknown";
  }
  return new Date(publishedTime).getFullYear().toString();
}

const SORTS = [
  { key: "", label: "Latest" },
  { key: "popular", label: "Most read" },
  { key: "reading", label: "Reading list" },
  { key: "discussed", label: "Most discussed" },
];

export default function BlogList({ posts }: { posts: PostSummary[] }) {
  const sp = useSearchParams();
  return <BlogListView posts={posts} level={(sp.get("level") || "").toLowerCase()} sort={sp.get("sort") || ""} />;
}

/**
 * The list for a known sort and level, without reading the URL. The posts page renders it with
 * the defaults as the Suspense fallback, so the prerendered HTML holds every post link.
 */
export function BlogListView({ posts, level, sort }: { posts: PostSummary[]; level: string; sort: string }) {
  // until counts load, "Most read" / "Most discussed" keep the newest-first order
  const stats = useStats();
  const reader = useReader();
  const reading = sort === "reading";
  const views = stats?.views ?? {};
  const comments = stats?.comments ?? {};

  let filtered = level ? posts.filter((p) => p.level === level) : posts;
  if (reading) {
    const history = reader?.history ?? {};
    filtered = filtered
      .filter((post) => readingPosition(history[post.slug]) !== null)
      .sort((a, b) => history[b.slug].t - history[a.slug].t);
  } else if (sort === "popular") {
    filtered = [...filtered].sort((a, b) => (views[b.slug] ?? 0) - (views[a.slug] ?? 0));
  } else if (sort === "discussed") {
    filtered = [...filtered].sort((a, b) => (comments[b.slug] ?? 0) - (comments[a.slug] ?? 0));
  }

  const hrefFor = (next: { sort?: string; level?: string }) => {
    const q = new URLSearchParams();
    const s = next.sort ?? sort;
    const l = next.level ?? level;
    if (s) {
      q.set("sort", s);
    }
    if (l) {
      q.set("level", l);
    }
    const qs = q.toString();
    return qs ? `/posts?${qs}` : "/posts";
  };

  const card = (post: PostSummary) => <PostCard key={post.slug} post={post} resume={reading} />;

  // Group by year only in the default chronological view
  const grouped: Record<string, PostSummary[]> = {};
  if (!sort) {
    for (const post of filtered) {
      const year = getYear(post.publishedTime);
      grouped[year] ??= [];
      grouped[year].push(post);
    }
  }
  const years = Object.keys(grouped).sort((a, b) => Number(b) - Number(a));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:flex sm:gap-x-6 border-b border-[var(--border)] text-sm">
        {SORTS.map((s) => (
          <Link
            key={s.key}
            href={hrefFor({ sort: s.key })}
            aria-current={sort === s.key ? "true" : undefined}
            scroll={false}
            className={`inline-flex items-center justify-center min-h-11 border-b-2 -mb-px transition-colors ${
              sort === s.key
                ? "border-[var(--accent)] text-[var(--accent)] font-semibold"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {level && (
        <Link
          className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm text-[var(--accent)]"
          href={hrefFor({ level: "" })}
          scroll={false}
        >
          Clear {level} filter ×
        </Link>
      )}
      {reading && (
        <div className="flex flex-wrap justify-between gap-2 text-sm text-[var(--muted)]">
          <p>Bookmarks and unfinished articles, most recent first.</p>
          <Link className="text-[var(--accent)] hover:underline" href="/sync">
            Sync devices →
          </Link>
        </div>
      )}
      {reading && !reader ? (
        <p role="status">Loading your reading list…</p>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {reading
              ? level
                ? "No saved articles at this difficulty."
                : "Bookmark a passage or start an article to find it here."
              : `No ${level} posts yet.`}
          </p>
          <Link href="/posts" className="text-xs underline underline-offset-2 text-gray-500">
            See all posts
          </Link>
        </div>
      ) : sort ? (
        <div>{filtered.map(card)}</div>
      ) : (
        <div className="space-y-10">
          {years.map((year) => (
            <section key={year}>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-widest">{year}</h2>
                <div className="flex-1 h-px bg-gray-200/70 dark:bg-gray-800/60" />
                <span className="text-xs text-gray-400 dark:text-gray-600">{grouped[year].length}</span>
              </div>
              <div>{grouped[year].map(card)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
