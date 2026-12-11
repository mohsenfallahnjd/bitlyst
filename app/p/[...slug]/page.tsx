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
import Comments from "@/components/Comments";
import CoverArt from "@/components/CoverArt";
import DifficultyBadge from "@/components/DifficultyBadge";
import FeaturedBadge from "@/components/FeaturedBadge";
import NewsletterForm from "@/components/NewsletterForm";
import { PostActionBar, PostRailActions } from "@/components/PostActions";
import { shortDate } from "@/components/PostCard";
import PostEngagement from "@/components/PostEngagement";
import PostNav from "@/components/PostNav";
import PostTransition from "@/components/PostTransition";
import ReadingProgress from "@/components/ReadingProgress";
import ReadTracker from "@/components/ReadTracker";
import RelatedContent from "@/components/RelatedContent";
import RelatedPosts from "@/components/RelatedPosts";
import ResumeReading from "@/components/ResumeReading";
import SeriesNav from "@/components/SeriesNav";
import ShareButton from "@/components/ShareButton";
import { CommentCount } from "@/components/StatCounts";
import { CommentIcon } from "@/components/StatIcons";
import TOC from "@/components/TOC";
import ViewCounter from "@/components/ViewCounter";
import { COVER_PLACEHOLDER_BG, HERO_COVER_HEIGHT, HERO_COVER_SIZES, HERO_COVER_WIDTH } from "@/lib/cover";
import { tagSlug } from "@/lib/format";
import { loadLabDocs, loadMarkdownBySlug, loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import rehypeImageSize from "@/lib/rehypeImageSize";
import { resolveRelationships } from "@/lib/relationships";
import { useMDXComponents } from "@/mdx-components";

const COVER = "aspect-[1200/630] w-full rounded-xl border border-gray-200/70 dark:border-gray-800 object-cover";

export default async function Page(props: PageProps<"/p/[...slug]">) {
  const params = await props.params;
  const slugParam = params.slug as string | string[] | undefined;
  const slugPath = Array.isArray(slugParam) ? slugParam.join("/") : (slugParam ?? "");
  const post = loadMarkdownBySlug(slugPath);

  if (!post) {
    notFound();
  }

  const postUrl = `https://bitlyst.blog/p/${post.slug}`;
  const wordCount = post.content.split(/\s+/).filter(Boolean).length;
  const readingTime = post.readingTime ?? 1;
  const author = post.authors[0];
  const topics = [...new Map((post.tags ?? []).map((t) => [tagSlug(t), t])).entries()];
  const [primaryTopic] = topics;
  const updated = post.modifiedTime && post.modifiedTime !== post.publishedTime ? post.modifiedTime : undefined;
  const actionProps = { slug: post.slug, title: post.title, url: postUrl, readingTime };
  const allPosts = loadMarkdownDocs();
  const relationships = resolveRelationships(
    { kind: "post", slug: post.slug },
    { posts: allPosts, lab: loadLabDocs(), notes: loadNoteDocs() }
  );

  return (
    <div data-post className="xl:grid xl:grid-cols-[minmax(0,1fr)_12rem] xl:gap-12">
      <ReadingProgress />
      <ReadTracker slug={post.slug} />
      <ResumeReading slug={post.slug} />

      {/* JSON-LD in the initial HTML (next/script would inject it after hydration) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://bitlyst.blog" },
                { "@type": "ListItem", position: 2, name: "Posts", item: "https://bitlyst.blog/posts" },
                { "@type": "ListItem", position: 3, name: post.title, item: postUrl },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: post.seoTitle ?? post.title,
              description: post.summary,
              datePublished: post.publishedTime,
              dateModified: post.modifiedTime || post.publishedTime,
              author: (post.authors || []).map((a) => ({ "@type": "Person", name: a.name, url: a.url })),
              mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
              publisher: {
                "@type": "Organization",
                name: "Bitlyst",
                logo: { "@type": "ImageObject", url: "https://bitlyst.blog/logo.svg" },
              },
              image: [shareImage(post)],
              keywords: (post.tags ?? []).join(", "),
              articleSection: post.tags?.[0],
              wordCount,
              timeRequired: `PT${post.readingTime ?? 1}M`,
              inLanguage: "en",
            },
          ]),
        }}
      />

      <div className="mx-auto w-full min-w-0 max-w-[42rem] xl:mx-0">
        {/* Header */}
        <header className="pb-8 mb-10 border-b border-gray-200/70 dark:border-gray-800/60">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500"
          >
            <Link href="/posts" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              Posts
            </Link>
            {primaryTopic && (
              <>
                <span aria-hidden>/</span>
                <Link
                  href={`/tags/${primaryTopic[0]}`}
                  className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                >
                  {primaryTopic[1]}
                </Link>
              </>
            )}
          </nav>

          <figure className="mb-8">
            <PostTransition slug={post.slug} part="cover">
              {post.cover ? (
                <Image
                  src={post.cover}
                  alt=""
                  width={HERO_COVER_WIDTH}
                  height={HERO_COVER_HEIGHT}
                  preload
                  sizes={HERO_COVER_SIZES}
                  className={`${COVER} ${COVER_PLACEHOLDER_BG}`}
                />
              ) : (
                <CoverArt tags={post.tags} variant="hero" className={COVER} />
              )}
            </PostTransition>
            {post.cover && post.coverAlt && (
              <figcaption className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
                {post.coverAlt}
              </figcaption>
            )}
          </figure>

          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <DifficultyBadge level={post.level} />
            <span className="inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-800/80 px-2.5 py-0.5 font-medium">
              {readingTime} min read
            </span>
          </div>

          {post.featuredIn && post.featuredIn.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
              {post.featuredIn.map((f) => (
                <FeaturedBadge key={f.url} feature={f} />
              ))}
            </div>
          )}

          {post.series && (
            <div className="mb-3">
              <SeriesNav post={post} variant="compact" />
            </div>
          )}

          <PostTransition slug={post.slug} part="title">
            <h1 className="text-[2rem] sm:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.12] text-balance text-gray-900 dark:text-gray-50">
              {post.title}
            </h1>
          </PostTransition>

          {post.summary && (
            <PostTransition slug={post.slug} part="summary">
              <p className="mt-4 text-lg sm:text-xl leading-relaxed text-pretty text-gray-500 dark:text-gray-400">
                {post.summary}
              </p>
            </PostTransition>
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
                  {post.publishedTime && <time dateTime={post.publishedTime}>{shortDate(post.publishedTime)}</time>}
                  {updated && (
                    <span>
                      · Updated <time dateTime={updated}>{shortDate(updated)}</time>
                    </span>
                  )}
                  <ViewCounter slug={post.slug} initial={0} />
                  <a
                    href="#comments"
                    className="inline-flex items-center gap-1 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                  >
                    <CommentIcon className="size-3" />
                    <CommentCount slug={post.slug} fallback="Discuss" />
                  </a>
                </div>
              </div>
            </div>
            <ShareButton title={post.title} url={postUrl} variant="icon" className="shrink-0" />
          </div>

          {(post.repoUrl || post.demoUrl) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {post.repoUrl && (
                <a
                  href={post.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View source repository on GitHub (opens in a new tab)"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                >
                  <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
                  </svg>
                  Repository
                  <span aria-hidden>↗</span>
                </a>
              )}
              {post.demoUrl && (
                <a
                  href={post.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open live demo (opens in a new tab)"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                >
                  Live demo
                  <span aria-hidden>↗</span>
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
            source={post.content}
            components={useMDXComponents()}
            options={{
              mdxOptions: {
                remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
                rehypePlugins: [rehypeSlug, rehypeHighlight, rehypeImageSize],
              },
            }}
          />
        </article>

        {post.references && post.references.length > 0 && (
          <section
            aria-labelledby="references-heading"
            className="mt-12 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-5"
          >
            <h2
              id="references-heading"
              className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3"
            >
              References
            </h2>
            <ol className="space-y-2 text-sm">
              {post.references.map((ref) => (
                <li key={ref.url} className="flex items-baseline gap-2">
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

        {topics.length > 0 && (
          <div className="mt-12 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-gray-400 dark:text-gray-500">Filed under</span>
            {topics.map(([slug, name]) => (
              <Link
                key={slug}
                href={`/tags/${slug}`}
                className="rounded-full bg-gray-100 dark:bg-gray-800/70 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 transition-colors"
              >
                #{name}
              </Link>
            ))}
          </div>
        )}

        <SeriesNav post={post} />

        <PostEngagement postSlug={post.slug} />

        <AuthorBio authors={post.authors} />

        <PostNav current={post.slug} />

        <Comments slug={post.slug} />

        <RelatedContent relationships={relationships} />

        <RelatedPosts current={post} allPosts={allPosts} excludeSlugs={relationships.posts.map((p) => p.slug)} />

        <NewsletterForm className="mt-14" />
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-24">
          <TOC />
          <PostRailActions {...actionProps} />
        </div>
      </aside>

      <PostActionBar {...actionProps} />
    </div>
  );
}

/** Absolute share image: the post's cover when set, else the generated card. */
function shareImage(post: { slug: string; cover?: string }) {
  return post.cover ? new URL(post.cover, "https://bitlyst.blog").href : `https://bitlyst.blog/og?slug=${post.slug}`;
}

export async function generateMetadata(props: PageProps<"/p/[...slug]">): Promise<Metadata> {
  const params = await props.params;
  const slugParam = params.slug as string | string[] | undefined;
  const slugPath = Array.isArray(slugParam) ? slugParam.join("/") : (slugParam ?? "");
  const page = loadMarkdownBySlug(slugPath);
  if (!page) {
    notFound();
  }

  const image = shareImage(page);
  const title = page.seoTitle ?? page.title;

  return {
    title,
    description: page.summary,
    keywords: ["bitlyst", ...(page.tags || [])],
    authors: page.authors,
    openGraph: {
      title,
      description: page.summary,
      publishedTime: page.publishedTime as string,
      modifiedTime: (page.modifiedTime || page.publishedTime) as string,
      tags: ["bitlyst", ...(page.tags || [])],
      url: `https://bitlyst.blog/p/${slugPath}`,
      type: "article",
      authors: page.authors.map((a) => a.name),
      siteName: "Bitlyst",
      images: [{ url: image, alt: title, ...(page.cover ? {} : { width: 1200, height: 630 }) }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: page.summary,
      images: [{ url: image, alt: title }],
    },
    alternates: { canonical: `https://bitlyst.blog/p/${slugPath}` },
  };
}

export async function generateStaticParams() {
  const all = loadMarkdownDocs();
  return all.map((p) => ({ slug: p.slug.split("/") }));
}
