import type { Metadata } from "next";
import Link from "next/link";
import { shortDate } from "@/components/PostCard";
import { loadNewsDocs } from "@/lib/mdSource";

export const metadata: Metadata = {
  title: "News — Web & Frontend Releases",
  description:
    "Short takes on new releases, framework updates, and shifts in JavaScript, React, and Next.js — what changed and why it matters.",
  alternates: { canonical: "/news" },
  openGraph: {
    title: "News · Bitlyst",
    description: "Short takes on new releases, framework updates, and shifts in JavaScript, React, and Next.js.",
    url: "/news",
    siteName: "Bitlyst",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "News · Bitlyst",
    description: "Short takes on new releases, framework updates, and shifts in JavaScript, React, and Next.js.",
  },
};

export default function NewsIndexPage() {
  const items = loadNewsDocs();

  return (
    <div className="mx-auto max-w-[42rem] space-y-10">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-blue-600 dark:text-blue-400">
          <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden />
          Release Radar
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">News</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Short takes on framework releases, new APIs, and shifts in the web ecosystem — what changed and whether you
          should care.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
          No news briefs published yet. Add an MDX file in <code className="text-xs">docs/news/</code> to publish the
          first one.
        </div>
      ) : (
        <ol className="divide-y divide-gray-200/70 dark:divide-gray-800/60 border-t border-gray-200/70 dark:border-gray-800/60">
          {items.map((item) => (
            <li key={item.slug} className="py-6 first:pt-6">
              <article className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 dark:text-gray-500">
                  {item.publishedTime && (
                    <time dateTime={item.publishedTime}>{shortDate(item.publishedTime)}</time>
                  )}
                  {item.readingTime && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{item.readingTime} min read</span>
                    </>
                  )}
                  {item.tags && item.tags.length > 0 && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="flex flex-wrap gap-1.5">
                        {item.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="text-gray-500 dark:text-gray-400">
                            #{tag}
                          </span>
                        ))}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                  <Link href={`/news/${item.slug}`} className="hover:underline">
                    {item.title}
                  </Link>
                </h2>

                {item.summary && (
                  <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{item.summary}</p>
                )}

                {item.sources && item.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-800 px-2.5 py-0.5 text-[11px] text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-600 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                      >
                        {src.label}
                        <span aria-hidden>↗</span>
                      </a>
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
