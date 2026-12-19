"use client";

import Link from "next/link";
import { useState } from "react";
import type { Topic } from "@/lib/tags";

export default function TopicBrowser({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");
  const [alphabetical, setAlphabetical] = useState(false);
  const term = query.trim().replace(/^#/, "").toLowerCase();
  const matches = topics.filter((t) => t.name.toLowerCase().includes(term) || t.slug.includes(term));
  if (alphabetical) {
    matches.sort((a, b) => a.name.localeCompare(b.name, "en"));
  }
  return (
    <section aria-label="Browse topics" className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="browse-input min-w-0 px-4 sm:flex-1"
          aria-label="Filter topics"
          placeholder="Find a topic…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="topic-link"
            aria-pressed={!alphabetical}
            onClick={() => setAlphabetical(false)}
          >
            Most articles
          </button>
          <button
            type="button"
            className="topic-link"
            aria-pressed={alphabetical}
            onClick={() => setAlphabetical(true)}
          >
            A–Z
          </button>
        </div>
      </div>
      <p role="status" className="text-sm text-[var(--muted)]">
        {matches.length ? `${matches.length} topic${matches.length === 1 ? "" : "s"}` : "No matching topics."}
      </p>
      {!matches.length && (
        <Link className="text-[var(--accent)] hover:underline" href={`/search?q=${encodeURIComponent(query.trim())}`}>
          Search inside articles and notes →
        </Link>
      )}
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((topic) => (
          <li key={topic.slug} className="min-w-0 border-b border-[var(--border)]">
            <Link
              href={`/tags/${topic.slug}`}
              className="group flex items-center gap-2 py-3 hover:text-[var(--accent)]"
            >
              <span aria-hidden className="text-[var(--accent)] font-mono">
                #
              </span>
              <span className="flex-1 text-sm font-medium [overflow-wrap:anywhere]">{topic.name}</span>
              <span className="text-xs tabular-nums text-[var(--muted)]">{topic.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
