"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import PixelSprite from "@/components/PixelSprite";
import type { SearchResult } from "@/lib/search";

type Props = {
  results: SearchResult[];
  topTags: string[];
  initialQuery: string;
  /** shown before the user types */
  popular: { slug: string; title: string; readingTime?: number }[];
};

// ── helpers ────────────────────────────────────────────────────

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenize(query: string): string[] {
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

function highlight(text: string, terms: string[]) {
  if (!terms.length || !text) {
    return <>{text}</>;
  }
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, idx) =>
        terms.some((t) => part.toLowerCase() === t.toLowerCase()) ? (
          <mark
            key={idx}
            className="bg-brand-100 dark:bg-brand-900/50 text-brand-900 dark:text-brand-100 rounded px-0.5 not-italic"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

function useDebounced<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => {
      clearTimeout(id);
    };
  }, [value, delayMs]);
  return debounced;
}

// ── component ──────────────────────────────────────────────────

export default function SearchClient({ results, topTags, initialQuery, popular }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebounced(query, 250);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pending = query.trim() !== initialQuery;

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q !== initialQuery && q === query.trim()) {
      router.replace(`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`, { scroll: false });
    }
  }, [debouncedQuery, initialQuery, query, router]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        (e.target as HTMLElement | null)?.isContentEditable;
      if (!isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const terms = useMemo(() => tokenize(initialQuery), [initialQuery]);
  const isEmpty = !initialQuery;

  return (
    <div className="space-y-6">
      {/* Input */}
      <div className="relative">
        <svg
          viewBox="0 0 16 16"
          fill="currentColor"
          className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--muted)] pointer-events-none"
        >
          <path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z" />
        </svg>

        <input
          ref={inputRef}
          id="article-search"
          maxLength={120}
          aria-label="Search articles and notes"
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          placeholder="Try “React” or “Promise.all”"
          autoFocus
          className="browse-input pl-10 pr-10"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Clear search"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" className="size-4">
              <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
        ) : (
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center rounded border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-[10px] font-mono text-gray-400 leading-none pointer-events-none">
            /
          </kbd>
        )}
      </div>

      <p role="status" className={pending ? "text-sm text-[var(--muted)]" : "sr-only"}>
        {pending ? "Searching…" : initialQuery ? `${results.length} results` : ""}
      </p>
      {/* Results count */}
      {!isEmpty && results.length > 0 && (
        <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
          {results.length} result{results.length !== 1 ? "s" : ""} for{" "}
          <span className="font-medium text-gray-600 dark:text-gray-300">&ldquo;{initialQuery}&rdquo;</span>
        </p>
      )}

      {/* Empty state — popular topics */}
      {isEmpty && popular.length > 0 && (
        <div className="space-y-2">
          <p className="section-label">Most read</p>
          <ul>
            {popular.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/p/${p.slug}`}
                  className="group flex items-baseline justify-between gap-3 border-b border-gray-200/70 dark:border-gray-800/60 py-3"
                >
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {p.title}
                  </span>
                  {p.readingTime && <span className="shrink-0 text-xs text-[var(--muted)]">{p.readingTime} min</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isEmpty && (
        <div className="space-y-3">
          <p className="section-label">Popular topics</p>
          <div className="flex flex-wrap gap-2">
            {topTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setQuery(tag);
                }}
                className="topic-link"
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <ul className="space-y-0.5">
          {results.map((doc) => (
            <li key={`${doc.kind}/${doc.slug}`}>
              <Link
                href={`/${doc.kind === "note" ? "notes" : "p"}/${doc.slug}`}
                className="group block -mx-3 rounded-xl px-3 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-900/60 border border-transparent hover:border-gray-100 dark:hover:border-gray-800/60 transition-all"
              >
                {doc.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {doc.tags.slice(0, 3).map((t) => (
                      <span key={t} className="text-xs text-[var(--muted)]">
                        {highlight(`#${t}`, terms)}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-base font-semibold text-gray-900 dark:text-gray-100 group-hover:text-brand-700 dark:group-hover:text-brand-300 transition-colors leading-snug">
                  {highlight(doc.title, terms)}
                </p>
                {doc.excerpt && (
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">
                    {highlight(doc.excerpt, terms)}
                  </p>
                )}
                {doc.readingTime && (
                  <p className="mt-1.5 text-xs text-[var(--muted)]">
                    {doc.kind === "note" ? "Note" : "Article"} · {doc.readingTime} min read
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* No results */}
      {!pending && !isEmpty && results.length === 0 && (
        <div className="py-8 text-center space-y-2 [overflow-wrap:anywhere]">
          <PixelSprite name="oops" size={60} className="mx-auto" />
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            No luck with &ldquo;{initialQuery}&rdquo;.
          </p>
          <p className="text-xs text-[var(--muted)]">Try fewer words or pick a topic below.</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {topTags.slice(0, 6).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setQuery(tag);
                }}
                className="topic-link"
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
