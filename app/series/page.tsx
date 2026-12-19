import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import PixelSprite from "@/components/PixelSprite";
import PostBadge from "@/components/PostBadge";
import SeriesProgress from "@/components/SeriesProgress";
import { pageMetadata } from "@/lib/publication";
import { getAllSeries } from "@/lib/series";

export const metadata: Metadata = pageMetadata(
  "/series",
  "Series",
  "Follow a topic across several articles, from JavaScript behavior to Next.js internals and performance benchmarks."
);

export default function SeriesIndexPage() {
  const all = getAllSeries();

  return (
    <div className="space-y-9">
      <PageIntro title="Series" sprite="rivet">
        Pick a series. Start at part one or jump straight to the bit you need.
      </PageIntro>

      <ul className="grid gap-x-12 gap-y-7 lg:grid-cols-2">
        {all.map((s) => {
          const total = s.parts.length + s.upcoming.length;
          return (
            <li key={s.slug} className="min-w-0 border-t border-[var(--border)] pt-6">
              <div className="flex items-start gap-4">
                <Link
                  href={`/series/${s.slug}`}
                  className="shrink-0 motion-safe:transition-transform hover:-rotate-6"
                  tabIndex={-1}
                  aria-hidden
                >
                  <PixelSprite name={s.mascot.sprite} size={56} animate={false} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl leading-tight font-bold tracking-tight">
                        <Link
                          href={`/series/${s.slug}`}
                          className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                        >
                          {s.name}
                        </Link>
                      </h2>
                      <PostBadge value={s.difficulty} />
                    </div>
                    <span className="text-xs text-[var(--muted)]">
                      {s.parts.length > 0 ? `${s.parts.length} of ${total} parts published` : "Starting soon"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{s.description}</p>
                </div>
              </div>

              {s.parts.length > 0 ? (
                <>
                  <ol className="mt-4 space-y-2 text-sm">
                    {s.parts.slice(0, 3).map((p, i) => (
                      <li key={p.slug} className="flex gap-2">
                        <span className="w-5 shrink-0 text-right tabular-nums text-[var(--muted)]">{i + 1}.</span>
                        <Link
                          href={`/p/${p.slug}`}
                          className="text-gray-700 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4">
                    <SeriesProgress parts={s.parts.map(({ slug, title }) => ({ slug, title }))} compact />
                  </div>
                </>
              ) : (
                <p className="mt-4 text-sm text-[var(--muted)]">Coming up · {s.upcoming[0]}</p>
              )}

              <Link
                href={`/series/${s.slug}`}
                className="mt-4 inline-block text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline underline-offset-2"
              >
                All parts →
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
