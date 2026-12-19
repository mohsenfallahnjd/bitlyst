import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import { shortDate } from "@/components/PostCard";
import { loadNoteDocs } from "@/lib/mdSource";
import { pageMetadata } from "@/lib/publication";

export function generateMetadata(): Metadata {
  const notes = loadNoteDocs();
  return {
    ...pageMetadata(
      "/notes",
      "Engineering notes",
      "Short explanations of JavaScript, React, Next.js, and browser behavior, each focused on one example."
    ),
    ...(notes.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default function NotesIndexPage() {
  const notes = loadNoteDocs();

  return (
    <div className="mx-auto max-w-[48rem] space-y-10">
      <PageIntro title="Notes" sprite="scout">
        One small surprise, one example. Short enough to read while the tests run.
      </PageIntro>

      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-8 space-y-4">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">First notes coming soon</p>
          <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            Engineering Notes will collect short, standalone technical observations alongside full-length articles. In
            the meantime, browse the full article archive or follow a series.
          </p>
          <div className="flex flex-wrap gap-3 pt-1 text-sm">
            <Link
              href="/posts"
              className="font-medium text-brand-600 dark:text-brand-400 hover:underline underline-offset-2"
            >
              All articles →
            </Link>
            <Link
              href="/series"
              className="font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
            >
              Browse series →
            </Link>
          </div>
        </div>
      ) : (
        <ol className="divide-y divide-gray-200/70 dark:divide-gray-800/60 border-t border-gray-200/70 dark:border-gray-800/60">
          {notes.map((note) => (
            <li key={note.slug} className="py-6">
              <article className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted)]">
                  {note.publishedTime && <time dateTime={note.publishedTime}>{shortDate(note.publishedTime)}</time>}
                  {note.category && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="font-medium text-gray-600 dark:text-gray-300">{note.category}</span>
                    </>
                  )}
                  <span aria-hidden>·</span>
                  <span>{note.readingTime} min read</span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold tracking-tight leading-snug text-gray-900 dark:text-gray-50">
                  <Link href={`/notes/${note.slug}`} className="hover:text-[var(--accent)] transition-colors">
                    {note.title}
                  </Link>
                </h2>

                {note.summary && <p className="text-base leading-relaxed text-[var(--muted)]">{note.summary}</p>}

                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 text-xs text-[var(--muted)]">
                    {note.tags.slice(0, 4).map((tag) => (
                      <Link
                        key={tag}
                        href={`/search?q=${encodeURIComponent(tag)}`}
                        className="text-[var(--accent)] hover:underline py-1"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
