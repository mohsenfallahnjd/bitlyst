"use client";

import Link from "next/link";
import { useState } from "react";
import type { Topic } from "@/lib/tags";

export default function TagsFilter({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase().replace(/^#/, "");
  const matches = term
    ? topics.filter((t) => t.name.toLowerCase().includes(term) || t.slug.includes(term))
    : topics.slice(0, 5);
  return (
    <div className="space-y-3">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Filter topics"
        placeholder="Find a topic…"
        className="browse-input min-h-11 px-3"
      />
      <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto p-1">
        {matches.map((t) => (
          <Link className="topic-link" key={t.slug} href={`/tags/${t.slug}`}>
            #{t.name} <span className="text-xs tabular-nums text-[var(--muted)]">{t.count}</span>
          </Link>
        ))}
        {!matches.length && (
          <p role="status" className="text-sm text-[var(--muted)]">
            No matching topics.
          </p>
        )}
      </div>
      <Link href="/tags" className="inline-flex items-center min-h-9 text-sm text-[var(--accent)] hover:underline">
        All {topics.length} topics →
      </Link>
    </div>
  );
}
