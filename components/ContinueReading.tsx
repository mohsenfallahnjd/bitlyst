"use client";

import Link from "next/link";
import { readingPosition, useReader } from "@/lib/reader";

export default function ContinueReading({ posts }: { posts: { slug: string; title: string }[] }) {
  const reader = useReader();
  if (!reader) {
    return null;
  }
  const { history } = reader;
  const next = posts
    .filter((post) => readingPosition(history[post.slug]) !== null)
    .sort((a, b) => history[b.slug].t - history[a.slug].t)[0];
  if (!next) {
    return null;
  }
  const progress = readingPosition(history[next.slug]) ?? 0;
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--accent-soft)] px-5 py-4">
      <Link className="group flex min-w-0 items-center gap-4" href={`/p/${next.slug}#resume`}>
        <svg
          className="size-10 shrink-0 -rotate-90 text-[var(--accent)]"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-hidden
        >
          <circle cx="20" cy="20" r="17" opacity=".15" />
          <circle
            cx="20"
            cy="20"
            r="17"
            pathLength="100"
            strokeDasharray={`${progress * 100} 100`}
            strokeLinecap="round"
          />
        </svg>
        <div>
          <h2 className="text-xs font-medium text-[var(--accent)]">Continue reading · {Math.round(progress * 100)}%</h2>
          <p className="font-semibold leading-snug group-hover:underline">{next.title}</p>
        </div>
      </Link>
      <Link href="/posts?sort=reading" className="text-sm font-medium text-[var(--accent)]">
        Reading list →
      </Link>
    </section>
  );
}
