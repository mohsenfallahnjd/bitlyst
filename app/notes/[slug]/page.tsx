import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { shortDate } from "@/components/PostCard";
import RelatedContent from "@/components/RelatedContent";
import ShareButton from "@/components/ShareButton";
import { tagSlug } from "@/lib/format";
import { loadLabDocs, loadMarkdownDocs, loadNoteBySlug, loadNoteDocs } from "@/lib/mdSource";
import rehypeImageSize from "@/lib/rehypeImageSize";
import { resolveRelationships } from "@/lib/relationships";
import { useMDXComponents } from "@/mdx-components";

export function generateStaticParams() {
  const params = loadNoteDocs().map((note) => ({ slug: note.slug }));
  // Next.js 16 Cache Components requires at least one param for build-time validation;
  // when docs/notes/ has no published entries yet, the sentinel slug resolves to notFound().
  return params.length > 0 ? params : [{ slug: "__empty__" }];
}

/** Cover when the note has one, otherwise the generated share card. */
function shareImage(note: { slug: string; cover?: string }) {
  return note.cover
    ? new URL(note.cover, "https://bitlyst.blog").href
    : `https://bitlyst.blog/og?kind=note&slug=${note.slug}`;
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const note = loadNoteBySlug(slug);
  if (!note) {
    return {};
  }

  const url = `https://bitlyst.blog/notes/${note.slug}`;
  const image = shareImage(note);
  const imageAlt = note.coverAlt ?? note.title;

  return {
    title: note.title,
    description: note.summary,
    keywords: ["bitlyst", "engineering notes", ...(note.tags ?? [])],
    authors: note.authors,
    alternates: { canonical: `/notes/${note.slug}` },
    openGraph: {
      title: note.title,
      description: note.summary,
      url,
      siteName: "Bitlyst",
      type: "article",
      publishedTime: note.publishedTime,
      modifiedTime: note.modifiedTime || note.publishedTime,
      tags: note.tags,
      images: [{ url: image, alt: imageAlt, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: note.title,
      description: note.summary,
      images: [{ url: image, alt: imageAlt }],
    },
  };
}

export default async function NoteDetailPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const note = loadNoteBySlug(slug);

  if (!note) {
    notFound();
  }

  const allNotes = loadNoteDocs();
  const currentIndex = allNotes.findIndex((n) => n.slug === note.slug);
  const newerNote = currentIndex > 0 ? allNotes[currentIndex - 1] : null;
  const olderNote = currentIndex >= 0 && currentIndex < allNotes.length - 1 ? allNotes[currentIndex + 1] : null;

  const pageUrl = `https://bitlyst.blog/notes/${note.slug}`;
  const updated = note.modifiedTime && note.modifiedTime !== note.publishedTime ? note.modifiedTime : undefined;
  const topics = [...new Map((note.tags ?? []).map((t) => [tagSlug(t), t])).entries()];
  const relationships = resolveRelationships(
    { kind: "note", slug: note.slug },
    { posts: loadMarkdownDocs(), lab: loadLabDocs(), notes: allNotes }
  );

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
                { "@type": "ListItem", position: 2, name: "Engineering Notes", item: "https://bitlyst.blog/notes" },
                { "@type": "ListItem", position: 3, name: note.title, item: pageUrl },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: note.title,
              description: note.summary,
              datePublished: note.publishedTime,
              dateModified: note.modifiedTime || note.publishedTime,
              author: note.authors.map((a) => ({ "@type": "Person", name: a.name, url: a.url })),
              image: [shareImage(note)],
              mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
              publisher: {
                "@type": "Organization",
                name: "Bitlyst",
                logo: { "@type": "ImageObject", url: "https://bitlyst.blog/logo.svg" },
              },
              keywords: (note.tags ?? []).join(", "),
              articleSection: note.category ?? "Engineering Notes",
              timeRequired: `PT${note.readingTime}M`,
              inLanguage: "en",
            },
          ]),
        }}
      />

      <header className="pb-6 mb-8 border-b border-gray-200/70 dark:border-gray-800/60">
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500"
        >
          <Link href="/notes" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
            Engineering Notes
          </Link>
          {note.category && (
            <>
              <span aria-hidden>/</span>
              <span className="text-gray-600 dark:text-gray-300">{note.category}</span>
            </>
          )}
        </nav>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center rounded-full bg-brand-50 dark:bg-brand-950/60 px-2.5 py-0.5 font-medium text-brand-700 dark:text-brand-300">
              Note
            </span>
            {note.publishedTime && <time dateTime={note.publishedTime}>{shortDate(note.publishedTime)}</time>}
            {updated && (
              <span>
                · Updated <time dateTime={updated}>{shortDate(updated)}</time>
              </span>
            )}
            <span aria-hidden>·</span>
            <span>{note.readingTime} min read</span>
          </div>
          <ShareButton title={note.title} url={pageUrl} variant="icon" className="shrink-0" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-balance text-gray-900 dark:text-gray-50">
          {note.title}
        </h1>

        {note.summary && (
          <p className="mt-3 text-base leading-relaxed text-gray-500 dark:text-gray-400">{note.summary}</p>
        )}
      </header>

      <article id="post-body" className="post-prose">
        <MDXRemote
          source={note.content}
          components={useMDXComponents()}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
              rehypePlugins: [rehypeSlug, rehypeHighlight, rehypeImageSize],
            },
          }}
        />
      </article>

      {note.references && note.references.length > 0 && (
        <section
          aria-labelledby="note-references-heading"
          className="mt-10 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-4"
        >
          <h2
            id="note-references-heading"
            className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2.5"
          >
            References
          </h2>
          <ol className="space-y-1.5 text-sm">
            {note.references.map((ref) => (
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

      <RelatedContent relationships={relationships} compact />

      {topics.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-1.5">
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

      <footer className="mt-12 pt-6 border-t border-gray-200/70 dark:border-gray-800/60 space-y-6">
        {(newerNote || olderNote) && (
          <nav aria-label="Note navigation" className="grid gap-3 sm:grid-cols-2">
            {olderNote ? (
              <Link
                href={`/notes/${olderNote.slug}`}
                className="rounded-xl border border-gray-200/80 dark:border-gray-800 p-3.5 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
              >
                <span className="block text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
                  ← Previous note
                </span>
                <span className="mt-1 block text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                  {olderNote.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {newerNote && (
              <Link
                href={`/notes/${newerNote.slug}`}
                className="rounded-xl border border-gray-200/80 dark:border-gray-800 p-3.5 text-right hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
              >
                <span className="block text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
                  Next note →
                </span>
                <span className="mt-1 block text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                  {newerNote.title}
                </span>
              </Link>
            )}
          </nav>
        )}

        <Link
          href="/notes"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          <span aria-hidden>←</span> All engineering notes
        </Link>
      </footer>
    </div>
  );
}
