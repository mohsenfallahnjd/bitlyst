import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import AuthorBio from "@/components/AuthorBio";
import DifficultyBadge from "@/components/DifficultyBadge";
import NewsletterForm from "@/components/NewsletterForm";
import { shortDate } from "@/components/PostCard";
import ReadingProgress from "@/components/ReadingProgress";
import RelatedContent from "@/components/RelatedContent";
import ShareButton from "@/components/ShareButton";
import TOC from "@/components/TOC";
import { COVER_PLACEHOLDER_BG, HERO_COVER_HEIGHT, HERO_COVER_SIZES, HERO_COVER_WIDTH } from "@/lib/cover";
import { tagSlug } from "@/lib/format";
import { type LabStatus, loadLabBySlug, loadLabDocs, loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import rehypeImageSize from "@/lib/rehypeImageSize";
import { resolveRelationships } from "@/lib/relationships";
import { useMDXComponents } from "@/mdx-components";

const COVER = "aspect-[1200/630] w-full rounded-xl border border-gray-200/70 dark:border-gray-800 object-cover";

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

export function generateStaticParams() {
  const params = loadLabDocs({ includeArchived: true }).map((exp) => ({ slug: exp.slug }));
  // Next.js 16 Cache Components requires at least one param for build-time validation;
  // when docs/lab/ has no published entries yet, the sentinel slug resolves to notFound().
  return params.length > 0 ? params : [{ slug: "__empty__" }];
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const exp = loadLabBySlug(slug);
  if (!exp) {
    return {};
  }

  const title = exp.seoTitle ?? exp.title;
  const url = `https://bitlyst.blog/lab/${exp.slug}`;
  const image = exp.cover ? new URL(exp.cover, "https://bitlyst.blog").href : undefined;

  return {
    title,
    description: exp.summary,
    keywords: ["bitlyst", "engineering lab", ...(exp.tags ?? [])],
    authors: exp.authors,
    alternates: { canonical: `/lab/${exp.slug}` },
    robots: exp.status === "archived" ? { index: false, follow: true } : undefined,
    openGraph: {
      title,
      description: exp.summary,
      url,
      siteName: "Bitlyst",
      type: "article",
      publishedTime: exp.publishedTime,
      modifiedTime: exp.modifiedTime || exp.publishedTime,
      tags: exp.tags,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: exp.summary,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
  };
}

export default async function LabDetailPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const exp = loadLabBySlug(slug);

  if (!exp) {
    notFound();
  }

  const pageUrl = `https://bitlyst.blog/lab/${exp.slug}`;
  const author = exp.authors[0];
  const updated = exp.modifiedTime && exp.modifiedTime !== exp.publishedTime ? exp.modifiedTime : undefined;
  const topics = [...new Map((exp.tags ?? []).map((t) => [tagSlug(t), t])).entries()];
  const relationships = resolveRelationships(
    { kind: "lab", slug: exp.slug },
    { posts: loadMarkdownDocs(), lab: loadLabDocs({ includeArchived: true }), notes: loadNoteDocs() }
  );

  return (
    <div data-post className="xl:grid xl:grid-cols-[minmax(0,1fr)_12rem] xl:gap-12">
      <ReadingProgress />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://bitlyst.blog" },
                { "@type": "ListItem", position: 2, name: "Engineering Lab", item: "https://bitlyst.blog/lab" },
                { "@type": "ListItem", position: 3, name: exp.title, item: pageUrl },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "TechArticle",
              headline: exp.seoTitle ?? exp.title,
              description: exp.summary,
              datePublished: exp.publishedTime,
              dateModified: exp.modifiedTime || exp.publishedTime,
              author: exp.authors.map((a) => ({ "@type": "Person", name: a.name, url: a.url })),
              mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
              publisher: {
                "@type": "Organization",
                name: "Bitlyst",
                logo: { "@type": "ImageObject", url: "https://bitlyst.blog/logo.svg" },
              },
              ...(exp.cover ? { image: [new URL(exp.cover, "https://bitlyst.blog").href] } : {}),
              keywords: (exp.tags ?? []).join(", "),
              articleSection: exp.category ?? "Engineering Lab",
              timeRequired: `PT${exp.readingTime}M`,
              inLanguage: "en",
            },
          ]),
        }}
      />

      <div className="mx-auto w-full min-w-0 max-w-[42rem] xl:mx-0">
        {exp.status === "archived" && (
          <div className="mb-6 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
            This experiment is archived and kept for reference. Results may not reflect current runtime or framework
            versions.
          </div>
        )}

        <header className="pb-8 mb-10 border-b border-gray-200/70 dark:border-gray-800/60">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500"
          >
            <Link href="/lab" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Engineering Lab
            </Link>
            {exp.category && (
              <>
                <span aria-hidden>/</span>
                <span className="text-gray-600 dark:text-gray-300">{exp.category}</span>
              </>
            )}
          </nav>

          {exp.cover && (
            <figure className="mb-8">
              <Image
                src={exp.cover}
                alt={exp.coverAlt ?? ""}
                width={HERO_COVER_WIDTH}
                height={HERO_COVER_HEIGHT}
                preload
                sizes={HERO_COVER_SIZES}
                className={`${COVER} ${COVER_PLACEHOLDER_BG}`}
              />
              {exp.coverAlt && (
                <figcaption className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
                  {exp.coverAlt}
                </figcaption>
              )}
            </figure>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium ${STATUS_STYLE[exp.status]}`}
            >
              {STATUS_LABEL[exp.status]}
            </span>
            <DifficultyBadge level={exp.level} />
            <span className="inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-800/80 px-2.5 py-0.5 font-medium">
              {exp.readingTime} min read
            </span>
          </div>

          <h1 className="text-[2rem] sm:text-[2.4rem] font-extrabold tracking-[-0.025em] leading-[1.15] text-balance text-gray-900 dark:text-gray-50">
            {exp.title}
          </h1>

          {exp.summary && (
            <p className="mt-4 text-lg leading-relaxed text-pretty text-gray-500 dark:text-gray-400">{exp.summary}</p>
          )}

          <div className="mt-7 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {author?.avatar && (
                <Image
                  src={author.avatar}
                  alt={author.name}
                  width={36}
                  height={36}
                  className="size-9 shrink-0 rounded-full object-cover"
                />
              )}
              <div className="min-w-0 text-xs leading-relaxed">
                <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{author?.name}</p>
                <div className="flex flex-wrap items-center gap-x-2.5 text-gray-500 dark:text-gray-400">
                  {exp.publishedTime && <time dateTime={exp.publishedTime}>{shortDate(exp.publishedTime)}</time>}
                  {updated && (
                    <span>
                      · Updated <time dateTime={updated}>{shortDate(updated)}</time>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <ShareButton title={exp.title} url={pageUrl} variant="icon" className="shrink-0" />
          </div>

          {(exp.repoUrl || exp.demoUrl) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {exp.repoUrl && (
                <a
                  href={exp.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View experiment repository on GitHub (opens in a new tab)"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                >
                  Repository <span aria-hidden>↗</span>
                </a>
              )}
              {exp.demoUrl && (
                <a
                  href={exp.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open live experiment demo (opens in a new tab)"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                >
                  Live demo <span aria-hidden>↗</span>
                </a>
              )}
            </div>
          )}
        </header>

        <div className="xl:hidden mb-8">
          <TOC collapsible />
        </div>

        <article id="post-body" className="post-prose">
          <MDXRemote
            source={exp.content}
            components={useMDXComponents()}
            options={{
              mdxOptions: {
                remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
                rehypePlugins: [rehypeSlug, rehypeHighlight, rehypeImageSize],
              },
            }}
          />
        </article>

        {exp.references && exp.references.length > 0 && (
          <section
            aria-labelledby="lab-references-heading"
            className="mt-12 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-5"
          >
            <h2
              id="lab-references-heading"
              className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3"
            >
              References
            </h2>
            <ol className="space-y-2 text-sm">
              {exp.references.map((ref) => (
                <li key={ref.url}>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-600 dark:text-brand-400 underline decoration-brand-600/30 dark:decoration-brand-400/30 underline-offset-[3px] hover:decoration-current transition-colors"
                  >
                    {ref.label}
                    <span className="ml-1 text-xs" aria-hidden>
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        <RelatedContent relationships={relationships} />

        {topics.length > 0 && (
          <div className="mt-12 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-gray-400 dark:text-gray-500">Tagged</span>
            {topics.map(([topicSlug, name]) => (
              <Link
                key={topicSlug}
                href={`/tags/${topicSlug}`}
                className="rounded-full bg-gray-100 dark:bg-gray-800/70 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 transition-colors"
              >
                #{name}
              </Link>
            ))}
          </div>
        )}

        <AuthorBio authors={exp.authors} />

        <div className="mt-10">
          <Link
            href="/lab"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            <span aria-hidden>←</span> Back to Engineering Lab
          </Link>
        </div>

        <NewsletterForm className="mt-14" />
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-24">
          <TOC />
        </div>
      </aside>
    </div>
  );
}
