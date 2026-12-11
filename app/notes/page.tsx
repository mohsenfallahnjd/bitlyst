import type { Metadata } from "next";
import Link from "next/link";
import { shortDate } from "@/components/PostCard";
import { loadNoteDocs } from "@/lib/mdSource";

export function generateMetadata(): Metadata {
  const notes = loadNoteDocs();
  return {
    title: "Engineering Notes",
    description:
      "Short, focused technical observations on JavaScript, React, Next.js, browser APIs, and software engineering.",
    alternates: { canonical: "/notes" },
    // Keep the index out of search results until the first real note is published
    robots: notes.length === 0 ? { index: false, follow: true } : undefined,
    openGraph: {
      title: "Engineering Notes · Bitlyst",
      description:
        "Short, focused technical observations on JavaScript, React, Next.js, browser APIs, and software engineering.",
      url: "/notes",
      siteName: "Bitlyst",
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: "Engineering Notes · Bitlyst",
      description:
        "Short, focused technical observations on JavaScript, React, Next.js, browser APIs, and software engineering.",
    },
  };
}

export default function NotesIndexPage() {
  const notes = loadNoteDocs();

  return (
    <div className="mx-auto max-w-[42rem] space-y-10">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          Engineering Notes
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
          Short technical observations
        </h1>
        <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          Concise engineering insights, language details, browser behaviors, and lessons worth remembering — each
          focused on a single idea.
        </p>
      </header>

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
            <li key={note.slug} className="py-5 first:pt-5">
              <article className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 dark:text-gray-500">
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

                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                  <Link href={`/notes/${note.slug}`} className="hover:text-[var(--accent)] transition-colors">
                    {note.title}
                  </Link>
                </h2>

                {note.summary && (
                  <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{note.summary}</p>
                )}

                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 text-xs text-gray-400 dark:text-gray-500">
                    {note.tags.slice(0, 4).map((tag) => (
                      <span key={tag}>#{tag}</span>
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
