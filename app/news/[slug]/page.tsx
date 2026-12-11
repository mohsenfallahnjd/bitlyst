import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import NewsletterForm from "@/components/NewsletterForm";
import { shortDate } from "@/components/PostCard";
import { loadNewsBySlug, loadNewsDocs } from "@/lib/mdSource";
import rehypeImageSize from "@/lib/rehypeImageSize";
import { useMDXComponents } from "@/mdx-components";

export function generateStaticParams() {
  return loadNewsDocs().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const item = loadNewsBySlug(slug);
  if (!item) {
    return {};
  }

  const title = item.seoTitle ?? item.title;
  const url = `https://bitlyst.blog/news/${item.slug}`;
  const image = item.cover
    ? new URL(item.cover, "https://bitlyst.blog").href
    : `https://bitlyst.blog/og?kind=news&slug=${item.slug}`;

  return {
    title,
    description: item.summary,
    alternates: { canonical: `/news/${item.slug}` },
    openGraph: {
      title,
      description: item.summary,
      url,
      siteName: "Bitlyst",
      type: "article",
      publishedTime: item.publishedTime,
      modifiedTime: item.modifiedTime || item.publishedTime,
      tags: item.tags,
      images: [{ url: image, alt: title, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: item.summary,
      images: [{ url: image, alt: title }],
    },
  };
}

export default async function NewsDetailPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const item = loadNewsBySlug(slug);

  if (!item) {
    notFound();
  }

  const postUrl = `https://bitlyst.blog/news/${item.slug}`;
  const components = useMDXComponents();

  return (
    <div className="mx-auto w-full min-w-0 max-w-[42rem]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://bitlyst.blog" },
                { "@type": "ListItem", position: 2, name: "News", item: "https://bitlyst.blog/news" },
                { "@type": "ListItem", position: 3, name: item.title, item: postUrl },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "NewsArticle",
              headline: item.seoTitle ?? item.title,
              description: item.summary,
              datePublished: item.publishedTime,
              dateModified: item.modifiedTime || item.publishedTime,
              author: item.authors.map((a) => ({ "@type": "Person", name: a.name, url: a.url })),
              image: [
                item.cover
                  ? new URL(item.cover, "https://bitlyst.blog").href
                  : `https://bitlyst.blog/og?kind=news&slug=${item.slug}`,
              ],
              mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
              publisher: {
                "@type": "Organization",
                name: "Bitlyst",
                logo: { "@type": "ImageObject", url: "https://bitlyst.blog/logo.svg" },
              },
            },
          ]),
        }}
      />

      <header className="pb-8 mb-10 border-b border-gray-200/70 dark:border-gray-800/60">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500"
        >
          <Link href="/news" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
            News
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate text-gray-600 dark:text-gray-300">{item.title}</span>
        </nav>

        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400 dark:text-gray-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-500/10 px-2.5 py-0.5 font-medium text-blue-700 dark:text-blue-300">
            News
          </span>
          {item.publishedTime && <time dateTime={item.publishedTime}>{shortDate(item.publishedTime)}</time>}
          {item.readingTime && (
            <>
              <span aria-hidden>·</span>
              <span>{item.readingTime} min read</span>
            </>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-50">
          {item.title}
        </h1>

        {item.summary && (
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-gray-600 dark:text-gray-400">{item.summary}</p>
        )}

        {item.sources && item.sources.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-400 dark:text-gray-500">Sources:</span>
            {item.sources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-800 px-3 py-1 text-xs text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
              >
                {src.label}
                <span aria-hidden>↗</span>
              </a>
            ))}
          </div>
        )}
      </header>

      <article className="prose prose-gray dark:prose-invert max-w-none">
        <MDXRemote
          source={item.content}
          components={components}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkGfm, remarkFrontmatter, remarkMdxFrontmatter],
              rehypePlugins: [rehypeSlug, rehypeHighlight, rehypeImageSize],
            },
          }}
        />
      </article>

      <footer className="mt-14 pt-8 border-t border-gray-200/70 dark:border-gray-800/60 space-y-8">
        <Link
          href="/news"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          <span aria-hidden>←</span> Back to all news
        </Link>
        <NewsletterForm />
      </footer>
    </div>
  );
}
