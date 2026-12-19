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
import Comments from "@/components/Comments";

import FeaturedBadge from "@/components/FeaturedBadge";
import { PostActions } from "@/components/PostActions";
import PostBadge from "@/components/PostBadge";
import { shortDate } from "@/components/PostCard";
import PostEngagement from "@/components/PostEngagement";
import PostTransition from "@/components/PostTransition";
import ReadTracker from "@/components/ReadTracker";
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
import { loadMarkdownBySlug, loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import { jsonLd } from "@/lib/publication";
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
  // Older posts repeat the frontmatter title as their first Markdown heading.
  const content = post.content.replace(/^\s*# +([^\n]+)\n/, (line, title: string) =>
    title.trim() === post.title ? "" : line
  );
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const readingTime = post.readingTime ?? 1;
  const author = post.authors[0];
  const topics = [...new Map((post.tags ?? []).map((t) => [tagSlug(t), t])).entries()];
  const [primaryTopic] = topics;
  const updated = post.modifiedTime && post.modifiedTime !== post.publishedTime ? post.modifiedTime : undefined;
  const actionProps = { slug: post.slug, title: post.title, url: postUrl, readingTime };
  const allPosts = loadMarkdownDocs();
  const relationships = resolveRelationships(
    { kind: "post", slug: post.slug },
    { posts: allPosts, notes: loadNoteDocs() }
  );

  return (
    <div
      data-post
      className="mx-auto max-w-[62rem] lg:grid lg:grid-cols-[minmax(0,42rem)_15rem] lg:justify-between lg:gap-12"
    >
      <ReadTracker slug={post.slug} />
      <ResumeReading slug={post.slug} />

      {/* JSON-LD in the initial HTML (next/script would inject it after hydration) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd([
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

      <div className="mx-auto w-full min-w-0 max-w-[42rem] lg:mx-0">
        {/* Header */}
        <header className="mb-7 sm:mb-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-medium">
              <Link href="/posts" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                Articles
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

            <div className="flex items-center gap-3">
              <PostBadge value={post.postType ?? post.level} />
              <span>{readingTime} min read</span>
            </div>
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
            <h1 className="story-title">{post.title}</h1>
          </PostTransition>

          {post.summary && (
            <PostTransition slug={post.slug} part="summary">
              <p className="mt-4 text-[1.0625rem] sm:text-xl leading-[1.55] text-pretty text-gray-600 dark:text-gray-300">
                {post.summary}
              </p>
            </PostTransition>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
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
                <p className="text-sm font-medium">
                  {post.authors.map((writer, index) => (
                    <span key={writer.name}>
                      {index > 0 && ", "}
                      <Link
                        className="hover:underline"
                        href={writer.name === "Mohsen Fallahnejad" ? "/about" : writer.url}
                      >
                        {writer.name}
                      </Link>
                    </span>
                  ))}
                </p>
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
                    className="inline-flex lg:hidden items-center gap-1 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                  >
                    <CommentIcon className="size-3" />
                    <CommentCount slug={post.slug} fallback="Discuss" />
                  </a>
                </div>
              </div>
            </div>
            <ShareButton title={post.title} url={postUrl} variant="icon" className="shrink-0 lg:hidden" />
          </div>

          {post.cover && (
            <figure className="mt-6 sm:mt-8">
              <PostTransition slug={post.slug} part="cover">
                <Image
                  src={post.cover}
                  alt=""
                  width={HERO_COVER_WIDTH}
                  height={HERO_COVER_HEIGHT}
                  preload
                  sizes={HERO_COVER_SIZES}
                  className={`${COVER} ${COVER_PLACEHOLDER_BG}`}
                />
              </PostTransition>
              {post.coverAlt && (
                <figcaption className="mt-2.5 text-center text-pretty text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                  {post.coverAlt}
                </figcaption>
              )}
            </figure>
          )}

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

        <div className="lg:hidden mb-8">
          <TOC collapsible />
        </div>

        <article id="post-body" className="post-prose">
          <MDXRemote
            source={content}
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
          <section aria-labelledby="references-heading" className="mt-10 border-l-2 border-[var(--border)] pl-5">
            <h2 id="references-heading" className="text-sm font-semibold mb-2">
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
          <div className="mt-8 flex flex-wrap items-center gap-2">
            {topics.map(([slug, name]) => (
              <Link key={slug} href={`/tags/${slug}`} className="topic-link">
                #{name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-8 space-y-9">
          <SeriesNav post={post} />
          <div className="space-y-7 border-t border-[var(--border)] pt-6">
            <PostEngagement postSlug={post.slug} />
            <Comments
              slug={post.slug}
              prompt={
                post.discussionPrompt ||
                (post.postType === "news"
                  ? "What would you try first?"
                  : post.postType === "article"
                    ? "How has this played out for you?"
                    : "What happened when you tried it?")
              }
            />
          </div>
          <RelatedPosts current={post} allPosts={allPosts} relationships={relationships} />
          <nav
            aria-label="Follow Bitlyst"
            className="flex flex-wrap gap-x-6 gap-y-3 border-t border-[var(--border)] pt-5 text-sm font-medium text-[var(--accent)] [&>a:hover]:underline"
          >
            <Link href="/about#subscribe">Subscribe by email</Link>
            <a href="/rss.xml">RSS feed</a>
            <Link href="/about#support">Support Bitlyst</Link>
          </nav>
        </div>
      </div>

      <PostActions {...actionProps} />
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
      images: [{ url: image, alt: page.coverAlt ?? title, ...(page.cover ? {} : { width: 1200, height: 630 }) }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: page.summary,
      images: [{ url: image, alt: page.coverAlt ?? title }],
    },
    alternates: { canonical: `https://bitlyst.blog/p/${slugPath}` },
  };
}

export async function generateStaticParams() {
  const all = loadMarkdownDocs();
  return all.map((p) => ({ slug: p.slug.split("/") }));
}
