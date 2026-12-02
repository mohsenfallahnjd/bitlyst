"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { shortDate } from "@/components/PostCard";

export type NewsStripItem = {
  slug: string;
  title: string;
  publishedTime?: string;
};

const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

/**
 * Renders the News strip on `/` only while at least one brief is under 14 days old.
 * Checks the clock on the client so `/` stays 100% static (no server re-render timer).
 */
export default function FreshNewsStrip({ items }: { items: NewsStripItem[] }) {
  const [fresh, setFresh] = useState<NewsStripItem[]>([]);

  useEffect(() => {
    const now = Date.now();
    setFresh(
      items.filter((item) => {
        if (!item.publishedTime) {
          return false;
        }
        const age = now - Date.parse(item.publishedTime);
        return age >= 0 && age <= MAX_AGE_MS;
      })
    );
  }, [items]);

  if (fresh.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="latest-news-heading">
      <div className="flex items-baseline justify-between mb-1">
        <h2
          id="latest-news-heading"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500"
        >
          <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden />
          News
        </h2>
        <Link
          href="/news"
          className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          All news →
        </Link>
      </div>
      <ul className="mt-2 divide-y divide-gray-200/70 dark:divide-gray-800/60 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/60 dark:bg-gray-900/30">
        {fresh.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/news/${item.slug}`}
              className="group flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 px-4 py-3 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors first:rounded-t-xl last:rounded-b-xl"
            >
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                {item.title}
              </span>
              {item.publishedTime && (
                <time dateTime={item.publishedTime} className="shrink-0 text-xs text-gray-400 dark:text-gray-500">
                  {shortDate(item.publishedTime)}
                </time>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
