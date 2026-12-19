import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ContinueReading from "@/components/ContinueReading";
import CoverArt from "@/components/CoverArt";
import NewsletterForm from "@/components/NewsletterForm";
import PixelSprite from "@/components/PixelSprite";
import PostCard, { PostStatsLine, shortDate } from "@/components/PostCard";
import PostTransition from "@/components/PostTransition";
import SurpriseMe from "@/components/SurpriseMe";
import { COVER_PLACEHOLDER_BG, HERO_COVER_HEIGHT, HERO_COVER_SIZES, HERO_COVER_WIDTH } from "@/lib/cover";
import { loadMarkdownDocs, loadNoteDocs, toSummary } from "@/lib/mdSource";
import { getAllSeries } from "@/lib/series";
import { getAllTopics } from "@/lib/tags";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const FEATURED_COVER =
  "aspect-[1200/630] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]";

function SectionTitle({ children, href, more }: { children: React.ReactNode; href?: string; more?: string }) {
  return (
    <div className="flex items-baseline justify-between mb-1">
      <h2 className="text-xl font-bold tracking-tight">{children}</h2>
      {href && (
        <Link href={href} className="text-sm font-medium text-[var(--accent)] hover:underline underline-offset-4">
          {more ?? "View all"} →
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const all = loadMarkdownDocs();

  const [featured, ...rest] = all;
  const latest = rest.slice(0, 8);
  const topics = getAllTopics(all).slice(0, 8);
  const notes = loadNoteDocs().slice(0, 4);
  const series = getAllSeries(all).filter((s) => s.parts.length > 0);

  return (
    <div className="space-y-10 sm:space-y-14">
      {featured && (
        <section aria-labelledby="newest-title">
          <Link
            href={`/p/${featured.slug}`}
            prefetch
            className="group grid items-center gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-9 lg:gap-14"
          >
            <div className="overflow-hidden rounded-2xl md:order-last">
              <PostTransition slug={featured.slug} part="cover">
                {featured.cover ? (
                  <Image
                    src={featured.cover}
                    alt=""
                    width={HERO_COVER_WIDTH}
                    height={HERO_COVER_HEIGHT}
                    preload
                    sizes={HERO_COVER_SIZES}
                    className={`${FEATURED_COVER} ${COVER_PLACEHOLDER_BG}`}
                  />
                ) : (
                  <CoverArt tags={featured.tags} variant="hero" className={FEATURED_COVER} />
                )}
              </PostTransition>
            </div>
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="section-label">Latest {featured.postType ?? "article"}</span>
                {featured.tags?.[0] && (
                  <span className="font-mono text-xs text-[var(--muted)]">#{featured.tags[0]}</span>
                )}
              </div>
              <PostTransition slug={featured.slug} part="title">
                <h1 id="newest-title" className="story-title group-hover:text-[var(--accent)] transition-colors">
                  {featured.title}
                </h1>
              </PostTransition>
              {featured.summary && (
                <PostTransition slug={featured.slug} part="summary">
                  <p className="mt-4 text-pretty leading-relaxed text-[var(--muted)] lg:text-lg">{featured.summary}</p>
                </PostTransition>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                  Read {featured.postType === "news" ? "the news" : "article"}{" "}
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
                <PostStatsLine post={toSummary(featured)} />
              </div>
            </div>
          </Link>
        </section>
      )}

      <ContinueReading posts={all.map(({ slug, title }) => ({ slug, title }))} />

      <section className="border-t border-[var(--border)] pt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">Fresh reads</h2>
          <SurpriseMe slugs={all.map((post) => post.slug)} />
        </div>
        <div className="mt-5 grid gap-x-7 gap-y-8 md:grid-cols-3">
          {latest.slice(0, 3).map((post) => (
            <PostCard key={post.slug} post={toSummary(post)} layout="feature" />
          ))}
        </div>
      </section>

      <div className="grid items-start gap-10 border-t border-[var(--border)] pt-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14">
        <section>
          <SectionTitle href="/posts" more="All articles">
            Keep exploring
          </SectionTitle>
          {latest.slice(3).map((p) => (
            <PostCard key={p.slug} post={toSummary(p)} />
          ))}
          <Link
            href="/posts"
            className="mt-4 flex items-center justify-center rounded-xl border border-gray-200/80 dark:border-gray-800 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:border-gray-300 hover:text-[var(--accent)] dark:hover:border-gray-700 transition-colors"
          >
            Browse all {all.length} articles →
          </Link>
        </section>

        <aside aria-label="Explore Bitlyst" className="space-y-10 lg:border-l lg:border-[var(--border)] lg:pl-8">
          {/* Explore topics */}
          {topics.length > 0 && (
            <section>
              <SectionTitle href="/tags" more="All">
                Explore topics
              </SectionTitle>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {topics.map((t) => (
                  <Link key={t.slug} href={`/tags/${t.slug}`} className="topic-link">
                    <span>#{t.name}</span>
                    <span className="text-[var(--muted)]">{t.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Notes */}
          {notes.length > 0 && (
            <section>
              <SectionTitle href="/notes" more="All">
                Notes
              </SectionTitle>
              <ul className="mt-2 divide-y divide-gray-200/70 dark:divide-gray-800/60 border-t border-gray-200/70 dark:border-gray-800/60">
                {notes.map((note) => (
                  <li key={note.slug}>
                    <Link href={`/notes/${note.slug}`} className="group flex flex-col gap-1 py-3 text-sm">
                      <span className="font-medium text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                        {note.title}
                      </span>
                      {note.publishedTime && (
                        <time
                          dateTime={note.publishedTime}
                          className="shrink-0 text-xs tabular-nums text-[var(--muted)]"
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
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {series.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/series/${s.slug}`} className="group flex items-center gap-3 py-2">
                      <PixelSprite name={s.mascot.sprite} size={32} animate={false} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-[var(--accent)] transition-colors">
                          {s.name}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          {s.parts.length} part{s.parts.length > 1 ? "s" : ""}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <NewsletterForm />
    </div>
  );
}
