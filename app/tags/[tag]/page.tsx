import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PostCard from "@/components/PostCard";
import { loadMarkdownDocs, toSummary } from "@/lib/mdSource";
import { jsonLd, pageMetadata } from "@/lib/publication";
import { getAllTopics, getPostsByTopic, MIN_INDEXABLE_POSTS } from "@/lib/tags";

export function generateStaticParams() {
  return getAllTopics().map((t) => ({ tag: t.slug }));
}

function findTopic(slug: string) {
  return getAllTopics().find((t) => t.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">): Promise<Metadata> {
  const { tag } = await params;
  const topic = findTopic(tag);
  if (!topic) {
    return {};
  }
  const latest = getPostsByTopic(tag)[0];
  const title = `${topic.name} articles`;
  const summary =
    topic.count === 1
      ? latest.summary || latest.title
      : `Explore ${topic.count} articles on ${topic.name}, including “${latest.title}”.`;
  return {
    ...pageMetadata(`/tags/${topic.slug}`, title, summary),
    ...(topic.count < MIN_INDEXABLE_POSTS ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function TopicPage({ params }: PageProps<"/tags/[tag]">) {
  const { tag } = await params;
  const all = loadMarkdownDocs();
  const topic = findTopic(tag);
  if (!topic) {
    notFound();
  }
  const posts = getPostsByTopic(tag, all);
  const related = getAllTopics(posts)
    .filter((t) => t.slug !== tag)
    .slice(0, 8);

  const url = `https://bitlyst.blog/tags/${topic.slug}`;

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${topic.name} posts`,
            url,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: posts.map((p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: `https://bitlyst.blog/p/${p.slug}`,
                name: p.title,
              })),
            },
          }),
        }}
      />

      <div className="space-y-2">
        <Link href="/tags" className="text-xs text-[var(--muted)] hover:text-gray-700 dark:hover:text-gray-300">
          ← All topics
        </Link>
        <h1 className="page-title">
          <span className="text-[var(--accent)]">#</span>
          {topic.name}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {topic.count} article{topic.count > 1 ? "s" : ""}
        </p>
      </div>

      <div>
        {posts.map((p) => (
          <PostCard key={p.slug} post={toSummary(p)} />
        ))}
      </div>

      {related.length > 0 && (
        <div className="pt-6 border-t border-gray-200/70 dark:border-gray-800/60">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)] mb-3">Related topics</h2>
          <div className="flex flex-wrap gap-2">
            {related.map((t) => (
              <Link key={t.slug} href={`/tags/${t.slug}`} className="topic-link">
                #{t.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
