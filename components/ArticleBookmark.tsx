"use client";

import { useId } from "react";
import { articleScrollProgress, scrollToArticleProgress } from "@/lib/articleScroll";
import { clearBookmark, setBookmark, useReader } from "@/lib/reader";

const iconBtn =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";

function BookmarkIcon({ filled }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    </svg>
  );
}

/** Save / jump / clear a manual reading bookmark (stored in localStorage). */
export default function ArticleBookmark({ slug, layout }: { slug: string; layout: "rail" | "bar" }) {
  const reader = useReader();
  const b = reader?.history[slug]?.b;
  const pct = b !== undefined ? Math.round(b * 100) : null;
  const menuId = useId();

  const save = () => {
    setBookmark(slug, articleScrollProgress());
  };

  if (layout === "bar") {
    return (
      <>
        <button
          type="button"
          onClick={(event) => {
            if (pct === null) {
              event.preventDefault();
              save();
            }
          }}
          popoverTarget={pct === null ? undefined : menuId}
          className={`${iconBtn} min-h-11 min-w-11 shrink-0 justify-center`}
          aria-label={pct !== null ? `Bookmark options at ${pct}%` : "Bookmark this spot"}
        >
          <BookmarkIcon filled={pct !== null} />
          {pct !== null && <span className="hidden min-[420px]:inline tabular-nums">{pct}%</span>}
        </button>
        {b !== undefined && (
          <div
            id={menuId}
            popover="auto"
            className="fixed inset-auto bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 m-0 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-sm text-[var(--fg)] shadow-xl [&>button]:block [&>button]:w-full [&>button]:rounded-lg [&>button]:px-3 [&>button]:min-h-11 [&>button]:text-left [&>button:hover]:bg-[var(--accent-soft)]"
          >
            <button
              type="button"
              popoverTarget={menuId}
              popoverTargetAction="hide"
              onClick={() => scrollToArticleProgress(b)}
            >
              Jump to bookmark · {pct}%
            </button>
            <button type="button" popoverTarget={menuId} popoverTargetAction="hide" onClick={save}>
              Move bookmark here
            </button>
            <button type="button" onClick={() => clearBookmark(slug)}>
              Remove bookmark
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mt-1 flex items-center gap-1">
      <button
        type="button"
        onClick={save}
        className={`${iconBtn} flex-1 justify-center bg-gray-100 dark:bg-gray-800 hover:text-[var(--accent)]`}
        aria-label={pct === null ? "Bookmark this spot in the article" : "Update bookmark"}
      >
        <BookmarkIcon filled={pct !== null} />
        {pct !== null ? "Update" : "Bookmark here"}
      </button>
      {b !== undefined && (
        <>
          <button
            type="button"
            onClick={() => scrollToArticleProgress(b)}
            className="min-h-9 rounded-full px-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            aria-label={`Jump to bookmark at ${pct}%`}
          >
            Go to {pct}%
          </button>
          <button
            type="button"
            onClick={() => clearBookmark(slug)}
            className="size-9 shrink-0 rounded-full text-[var(--muted)] hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Remove bookmark"
            title="Remove bookmark"
          >
            <span aria-hidden>×</span>
          </button>
        </>
      )}
    </div>
  );
}
