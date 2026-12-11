import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CoverArt from "@/components/CoverArt";
import FreshNewsStrip from "@/components/FreshNewsStrip";
import NewsletterForm from "@/components/NewsletterForm";
import PixelSprite from "@/components/PixelSprite";
import PostCard, { PostStatsLine, shortDate } from "@/components/PostCard";
import PostTransition from "@/components/PostTransition";
import { TotalReads } from "@/components/StatCounts";
import { COVER_PLACEHOLDER_BG, HERO_COVER_HEIGHT, HERO_COVER_WIDTH } from "@/lib/cover";
import { type LabStatus, loadLabDocs, loadMarkdownDocs, loadNewsDocs, loadNoteDocs, toSummary } from "@/lib/mdSource";
import { getAllSeries } from "@/lib/series";
import { getAllTopics } from "@/lib/tags";

const LAB_STATUS_STYLE: Record<LabStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  completed: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  archived: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

const LAB_STATUS_LABEL: Record<LabStatus, string> = {
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Featured cover: 1200×630 on mobile; on sm+ it fills the left column (cropped) beside the text.
const FEATURED_COVER =
  "aspect-[1200/630] w-full object-cover sm:absolute sm:inset-0 sm:h-full sm:aspect-auto transition-transform duration-500 ease-out group-hover:scale-[1.02]";

function SectionTitle({ children, href, more }: { children: React.ReactNode; href?: string; more?: string }) {
  return (
    <div className="flex items-baseline justify-between mb-1">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">{children}</h2>
      {href && (
        <Link
          href={href}
          className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          {more ?? "View all"} →
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const all = loadMarkdownDocs();
  const recentNews = loadNewsDocs()
    .slice(0, 3)
    .map(({ slug, title, publishedTime }) => ({ slug, title, publishedTime }));

  const [featured, ...rest] = all;
  const latest = rest.slice(0, 8);
  const topics = getAllTopics(all).slice(0, 8);
  const lab = loadLabDocs().slice(0, 3);
  const notes = loadNoteDocs().slice(0, 4);
  const series = getAllSeries(all).filter((s) => s.parts.length > 0);

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="space-y-3 pt-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          Independent Engineering Publication
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-gray-900 dark:text-gray-50">
          Engineering beyond the surface.
        </h1>
        <p className="text-gray-500 dark:text-gray-400 max-w-xl leading-relaxed">
          Technical explorations, frontend architecture, JavaScript and browser internals, and evidence-driven software
          engineering. {all.length} articles
          <TotalReads prefix=", " /> and counting.
        </p>
      </section>

      {/* Newest */}
      {featured && (
        <section aria-labelledby="newest-title">
          <Link
            href={`/p/${featured.slug}`}
            // prefetch the post itself, not just the shared route shell, so the header renders in the same
            // commit as the click and the cover/title/summary morph instead of passing through loading.tsx
            prefetch={true}
            className="group grid sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:items-center overflow-hidden rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900/40 shadow-sm hover:border-gray-300 dark:hover:border-gray-700 hover:shadow-lg transition"
          >
            <div className="relative overflow-hidden sm:self-stretch sm:min-h-52">
              <PostTransition slug={featured.slug} part="cover">
                {featured.cover ? (
                  <Image
                    src={featured.cover}
                    alt=""
                    width={HERO_COVER_WIDTH}
                    height={HERO_COVER_HEIGHT}
                    preload
                    sizes="(min-width: 640px) 19rem, 100vw"
                    className={`${FEATURED_COVER} ${COVER_PLACEHOLDER_BG}`}
                  />
                ) : (
                  <CoverArt tags={featured.tags} variant="hero" className={FEATURED_COVER} />
                )}
              </PostTransition>
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-gray-950/80 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)] shadow-sm backdrop-blur">
                <span className="size-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
                Newest post
              </span>
            </div>
            <div className="p-4 sm:p-5">
              <PostTransition slug={featured.slug} part="title">
                <h2
                  id="newest-title"
                  className="text-xl sm:text-2xl font-bold tracking-tight leading-tight text-balance text-gray-900 dark:text-gray-50 group-hover:text-[var(--accent)] transition-colors"
                >
                  {featured.title}
                </h2>
              </PostTransition>
              {featured.summary && (
                <PostTransition slug={featured.slug} part="summary">
                  <p className="mt-2 line-clamp-3 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    {featured.summary}
                  </p>
                </PostTransition>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/70 dark:border-gray-800 pt-3">
                <PostStatsLine post={toSummary(featured)} />
                <span className="text-sm font-semibold text-[var(--accent)]">
                  Read post <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Explore topics */}
      {topics.length > 0 && (
        <section aria-labelledby="topics-heading">
          <SectionTitle href="/tags" more="All topics">
            Explore topics
          </SectionTitle>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <Link
                key={t.slug}
                href={`/tags/${t.slug}`}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200/90 dark:border-gray-800 bg-surface-light dark:bg-surface-dark px-3 py-1 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <span>#{t.name}</span>
                <span className="text-gray-400 dark:text-gray-500">{t.count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest news (auto-hides on client after 14 days) */}
      {recentNews.length > 0 && <FreshNewsStrip items={recentNews} />}

      {/* Engineering Lab */}
      {lab.length > 0 && (
        <section>
          <SectionTitle href="/lab" more="All experiments">
            Engineering Lab
          </SectionTitle>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {lab.map((exp) => (
              <li key={exp.slug}>
                <Link
                  href={`/lab/${exp.slug}`}
                  className="group flex h-full flex-col justify-between rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ${LAB_STATUS_STYLE[exp.status]}`}
                      >
                        {LAB_STATUS_LABEL[exp.status]}
                      </span>
                      {exp.category && <span className="text-gray-400 dark:text-gray-500">{exp.category}</span>}
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                      {exp.title}
                    </h3>
                    {exp.summary && (
                      <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400 line-clamp-2">
                        {exp.summary}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Latest */}
      <section>
        <SectionTitle href="/posts" more={`All ${all.length} articles`}>
          Latest
        </SectionTitle>
        {latest.map((p) => (
          <PostCard key={p.slug} post={toSummary(p)} />
        ))}
        <Link
          href="/posts"
          className="mt-4 flex items-center justify-center rounded-xl border border-gray-200/80 dark:border-gray-800 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:border-gray-300 hover:text-[var(--accent)] dark:hover:border-gray-700 transition-colors"
        >
          Browse all {all.length} articles →
        </Link>
      </section>

      {/* Engineering Notes */}
      {notes.length > 0 && (
        <section>
          <SectionTitle href="/notes" more="All notes">
            Engineering Notes
          </SectionTitle>
          <ul className="mt-2 divide-y divide-gray-200/70 dark:divide-gray-800/60 border-t border-gray-200/70 dark:border-gray-800/60">
            {notes.map((note) => (
              <li key={note.slug}>
                <Link
                  href={`/notes/${note.slug}`}
                  className="group flex items-baseline justify-between gap-4 py-3 text-sm"
                >
                  <span className="font-medium text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                    {note.title}
                  </span>
                  {note.publishedTime && (
                    <time
                      dateTime={note.publishedTime}
                      className="shrink-0 text-xs tabular-nums text-gray-400 dark:text-gray-500"
                    >
                      {shortDate(note.publishedTime)}
                    </time>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Series */}
      {series.length > 0 && (
        <section>
          <SectionTitle href="/series">Series</SectionTitle>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Short posts on one theme, meant to be read in order. Each part stands alone, and together they build the
            full picture.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {series.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/series/${s.slug}`}
                  className="group flex items-center gap-3 rounded-xl border border-gray-200/80 dark:border-gray-800 p-3 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
                >
                  <PixelSprite name={s.mascot.sprite} size={32} animate={false} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-[var(--accent)] transition-colors">
                      {s.name}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      {s.parts.length} part{s.parts.length > 1 ? "s" : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <NewsletterForm />
    </div>
  );
}
