import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import DonatePrompt from "@/components/DonatePrompt";
import FeaturedBadge, { FeatureIcon, featureKind } from "@/components/FeaturedBadge";
import NewsletterForm from "@/components/NewsletterForm";
import PixelSprite from "@/components/PixelSprite";
import { StatTiles } from "@/components/StatCounts";
import TopicRequest from "@/components/TopicRequest";
import { loadMarkdownDocs } from "@/lib/mdSource";
import { getAllSeries } from "@/lib/series";
import { getAllTopics } from "@/lib/tags";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Bitlyst — an independent engineering publication on frontend architecture, JavaScript internals, and practical software engineering, written by Mohsen Fallahnejad.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "profile",
    url: "/about",
    title: "About Bitlyst & Mohsen Fallahnejad",
    description:
      "An independent engineering publication focused on technical depth, practical investigations, and evidence-driven explanations.",
  },
};

const LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/mohsenfallahnjd",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/mohsenfallahnjd/",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z" />
      </svg>
    ),
  },
  {
    label: "X / Twitter",
    href: "https://x.com/themohsenme",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M9.294 7.293 14.99 0h-1.35L8.67 6.36 4.38 0H0l5.977 8.7L0 16h1.35l5.228-6.082L11.62 16H16zM6.21 8.779l-.606-.867L1.83.99h2.075l3.89 5.568.606.867 5.054 7.232h-2.075z" />
      </svg>
    ),
  },
  {
    label: "Website",
    href: "https://themohsen.me",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM4.5 7.5a.5.5 0 0 0 0 1h5.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3a.5.5 0 0 0 0-.708l-3-3a.5.5 0 1 0-.708.708L10.293 7.5Z" />
      </svg>
    ),
  },
];

const PILLARS = [
  {
    title: "JavaScript & Frontend Internals",
    description:
      "Execution models, V8 optimization, browser rendering, event loop mechanics, memory, and React internals.",
  },
  {
    title: "Frontend Architecture",
    description:
      "React and Next.js architecture, Server Components, caching, rendering strategies, TypeScript, and performance.",
  },
  {
    title: "Engineering Practices",
    description: "Software design, code review, testing strategies, technical decision-making, and maintainability.",
  },
  {
    title: "AI & Software Development",
    description: "AI coding assistants, agentic workflows, code quality, and practical limits in real codebases.",
  },
];

const PHILOSOPHY = [
  "Understand how things actually work under the hood rather than stopping at surface-level APIs.",
  "Question common assumptions and verify claims through reproducible examples and measurements.",
  "Explain technical concepts clearly — plain mental models before jargon, diagrams when they beat prose.",
  "Surface real trade-offs instead of presenting any tool or pattern as universally good or bad.",
];

export default function AboutPage() {
  const posts = loadMarkdownDocs();
  const allTopics = getAllTopics(posts);
  const topics = allTopics.slice(0, 12);
  const series = getAllSeries(posts).filter((s) => s.parts.length > 0);
  const avgRead = Math.round(posts.reduce((s, p) => s + (p.readingTime ?? 0), 0) / Math.max(posts.length, 1));

  const featuredPosts = posts.filter((p) => p.featuredIn?.length);
  const featureCount = featuredPosts.reduce((n, p) => n + (p.featuredIn?.length ?? 0), 0);
  const outlets = [...new Map(featuredPosts.flatMap((p) => p.featuredIn!).map((f) => [f.name, f])).values()];

  const figures = [
    { value: posts.length, label: "articles" },
    { value: allTopics.length, label: "topics" },
    { value: `~${avgRead} min`, label: "avg read" },
  ];

  return (
    <div className="mx-auto max-w-[42rem] space-y-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            mainEntity: {
              "@type": "Person",
              name: "Mohsen Fallahnejad",
              url: "https://themohsen.me",
              image: "https://bitlyst.blog/mohsen-pic.png",
              jobTitle: "Frontend developer",
              sameAs: LINKS.map((l) => l.href),
              knowsAbout: topics.map((t) => t.name),
            },
          }),
        }}
      />

      {/* About Bitlyst */}
      <section className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            About Bitlyst
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-gray-50">
            Engineering beyond the surface.
          </h1>
        </div>

        <div className="space-y-4 text-[1.0625rem] leading-relaxed text-gray-700 dark:text-gray-300">
          <p>
            Bitlyst is an independent engineering publication focused on frontend architecture, JavaScript and browser
            internals, reproducible technical investigations, and practical software engineering.
          </p>
          <p>
            It exists for developers who want to understand <em>why</em> their tools behave the way they do — why the
            event loop orders work a certain way, how React schedules updates, what Next.js actually caches, and where
            abstractions help or hurt.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-4 space-y-1.5"
            >
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{pillar.title}</h2>
              <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">{pillar.description}</p>
            </div>
          ))}
        </div>

        <dl className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-px overflow-hidden rounded-xl border border-gray-200/80 dark:border-gray-800 bg-gray-200/80 dark:bg-gray-800">
          {figures.map(({ value, label }) => (
            <div key={label} className="bg-surface-light dark:bg-surface-dark px-4 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500">{label}</dt>
              <dd className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-50">{value}</dd>
            </div>
          ))}
          <StatTiles
            tileClass="bg-surface-light dark:bg-surface-dark px-4 py-3"
            labelClass="text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500"
            valueClass="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-50"
          />
        </dl>
      </section>

      {/* Editorial Philosophy */}
      <section className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
          Editorial philosophy
        </h2>
        <ul className="space-y-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          {PHILOSOPHY.map((point) => (
            <li key={point} className="flex gap-3">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-600 dark:bg-brand-400" aria-hidden />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* About the Author */}
      <section className="space-y-5 rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-6">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
          About the author
        </h2>
        <div className="flex items-center gap-4">
          <Image
            src="/mohsen-pic.png"
            alt="Mohsen Fallahnejad"
            width={72}
            height={72}
            className="rounded-2xl object-cover size-[72px] shrink-0 ring-1 ring-black/5 dark:ring-white/10"
            preload
          />
          <div className="space-y-1">
            <h3 className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-50">Mohsen Fallahnejad</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Frontend developer · Author of Bitlyst</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          I build web applications with JavaScript, React, and Next.js, and use Bitlyst to research, test, and document
          how frontend systems behave in practice. Every article starts from a real engineering question, bug, or
          architectural trade-off.
        </p>
        <div className="flex flex-wrap gap-2">
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer me"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
            >
              {l.icon}
              {l.label}
            </a>
          ))}
        </div>
      </section>

      {/* Featured in */}
      {featuredPosts.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Featured in
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {featureCount} features · {featuredPosts.length} posts · {outlets.length} outlets
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {outlets.map((f) => (
              <span
                key={f.name}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 ring-1 ring-amber-300/70 dark:ring-amber-400/30"
              >
                <FeatureIcon kind={featureKind(f)} className="size-3.5" />
                {f.name}
              </span>
            ))}
          </div>
          <ul className="grid gap-2">
            {featuredPosts.map((p) => (
              <li
                key={p.slug}
                className="rounded-lg border border-gray-200/80 dark:border-gray-800 px-3 py-2.5 transition-colors hover:border-amber-300 dark:hover:border-amber-400/40"
              >
                <Link
                  href={`/p/${p.slug}`}
                  className="text-sm font-semibold text-gray-900 dark:text-gray-50 hover:underline"
                >
                  {p.title}
                </Link>
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                  {p.featuredIn!.map((f) => (
                    <FeaturedBadge key={f.url} feature={f} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Where to start */}
      {series.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Where to start
            </h2>
            <Link
              href="/series"
              className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              All series →
            </Link>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Follow a structured series to explore a topic in depth, or browse by subject below.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {series.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/series/${s.slug}`}
                  className="group flex items-start gap-3 rounded-xl border border-gray-200/80 dark:border-gray-800 p-3.5 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
                >
                  <PixelSprite name={s.mascot.sprite} size={32} animate={false} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                      {s.name}
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{s.description}</span>
                    <span className="block pt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
                      {s.parts.length} part{s.parts.length > 1 ? "s" : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Topics */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
            Browse by topic
          </h2>
          <Link
            href="/tags"
            className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            All topics →
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <Link
              key={t.slug}
              href={`/tags/${t.slug}`}
              className="rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
            >
              #{t.name} <span className="text-gray-400 dark:text-gray-600">{t.count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Talk to me */}
      <section className="grid gap-4">
        <TopicRequest />
        <NewsletterForm />
      </section>

      <DonatePrompt className="!mt-0" />
    </div>
  );
}
