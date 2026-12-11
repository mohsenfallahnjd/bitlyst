import type { Metadata } from "next";
import Link from "next/link";
import DifficultyBadge from "@/components/DifficultyBadge";
import { shortDate } from "@/components/PostCard";
import { type LabStatus, loadLabDocs } from "@/lib/mdSource";

const STATUS_STYLE: Record<LabStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  completed: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  archived: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

const STATUS_LABEL: Record<LabStatus, string> = {
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};

export function generateMetadata(): Metadata {
  const experiments = loadLabDocs();
  return {
    title: "Engineering Lab",
    description:
      "Reproducible technical experiments, benchmarks, and investigations into JavaScript, React, Next.js, and browser internals.",
    alternates: { canonical: "/lab" },
    // Keep the index out of search results until the first real experiment is published
    robots: experiments.length === 0 ? { index: false, follow: true } : undefined,
    openGraph: {
      title: "Engineering Lab · Bitlyst",
      description:
        "Reproducible technical experiments, benchmarks, and investigations into JavaScript, React, Next.js, and browser internals.",
      url: "/lab",
      siteName: "Bitlyst",
      type: "website",
      locale: "en_US",
    },
  };
}

export default function LabIndexPage() {
  const experiments = loadLabDocs();

  return (
    <div className="mx-auto max-w-[42rem] space-y-10">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          Engineering Lab
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
          Reproducible experiments & benchmarks
        </h1>
        <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          Structured technical investigations with explicit hypotheses, methodology, measurements, and reproducible
          code.
        </p>
      </header>

      {experiments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-8 space-y-4">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">First experiment in preparation</p>
          <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            Engineering Lab publishes reproducible benchmarks and technical investigations backed by real measurements
            and source repositories. While the first Lab study is being prepared, explore the existing benchmark series
            and deep-dive articles.
          </p>
          <div className="flex flex-wrap gap-3 pt-1 text-sm">
            <Link
              href="/series/under-the-benchmark"
              className="font-medium text-brand-600 dark:text-brand-400 hover:underline underline-offset-2"
            >
              Under the Benchmark series →
            </Link>
            <Link
              href="/posts"
              className="font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
            >
              All articles →
            </Link>
          </div>
        </div>
      ) : (
        <ol className="space-y-4">
          {experiments.map((exp) => (
            <li
              key={exp.slug}
              className="rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-5 sm:p-6 transition-colors hover:border-gray-300 dark:hover:border-gray-700"
            >
              <article className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium ${STATUS_STYLE[exp.status]}`}
                  >
                    {STATUS_LABEL[exp.status]}
                  </span>
                  {exp.category && (
                    <span className="rounded-full bg-gray-100 dark:bg-gray-800/80 px-2.5 py-0.5 font-medium text-gray-600 dark:text-gray-300">
                      {exp.category}
                    </span>
                  )}
                  <DifficultyBadge level={exp.level} />
                  {exp.publishedTime && (
                    <time dateTime={exp.publishedTime} className="text-gray-400 dark:text-gray-500">
                      {shortDate(exp.publishedTime)}
                    </time>
                  )}
                  <span className="text-gray-400 dark:text-gray-500">· {exp.readingTime} min read</span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
                  <Link href={`/lab/${exp.slug}`} className="hover:text-[var(--accent)] transition-colors">
                    {exp.title}
                  </Link>
                </h2>

                {exp.summary && (
                  <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{exp.summary}</p>
                )}

                {(exp.repoUrl || exp.demoUrl) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {exp.repoUrl && (
                      <a
                        href={exp.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-800 px-2.5 py-0.5 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                      >
                        Repository <span aria-hidden>↗</span>
                      </a>
                    )}
                    {exp.demoUrl && (
                      <a
                        href={exp.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-800 px-2.5 py-0.5 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                      >
                        Live demo <span aria-hidden>↗</span>
                      </a>
                    )}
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
