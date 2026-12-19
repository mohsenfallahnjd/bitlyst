import Link from "next/link";
import type { DocMeta } from "@/lib/mdSource";
import type { ResolvedRelationships } from "@/lib/relationships";
import { getSeries } from "@/lib/series";

export function getRelatedPosts(
  current: DocMeta,
  all: DocMeta[],
  options?: { limit?: number; excludeSlugs?: string[] }
): DocMeta[] {
  const limit = options?.limit ?? 3;
  const excluded = new Set([current.slug, ...(options?.excludeSlugs ?? [])]);
  const currentTags = new Set((current.tags ?? []).map((t) => t.toLowerCase()));
  return all
    .filter((p) => !excluded.has(p.slug))
    .map((p) => ({
      post: p,
      score: (p.tags ?? []).filter((t) => currentTags.has(t.toLowerCase())).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post);
}

export default function RelatedPosts({
  current,
  allPosts,
  relationships,
}: {
  current: DocMeta;
  allPosts: DocMeta[];
  relationships: ResolvedRelationships;
}) {
  const parts = current.series ? getSeries(current.series)?.parts : undefined;
  const next = parts?.[parts.findIndex((p) => p.slug === current.slug) + 1];
  const curated = [...relationships.posts, ...relationships.notes].filter(
    (item) => item.kind === "note" || item.slug !== next?.slug
  );
  const related = getRelatedPosts(current, allPosts, {
    excludeSlugs: [...relationships.posts.map((item) => item.slug), ...(next ? [next.slug] : [])],
    limit: Math.max(0, 3 - curated.length),
  });
  const minutes = new Map(allPosts.map((post) => [post.slug, post.readingTime]));
  const items = [
    ...curated,
    ...related.map((post) => ({ slug: post.slug, title: post.title, href: `/p/${post.slug}`, kind: "post" })),
  ];
  if (!items.length) {
    return null;
  }
  return (
    <section className="border-t border-[var(--border)] pt-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Read next</h2>
        <Link href="/posts" className="text-sm text-[var(--accent)] hover:underline">
          All articles →
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-[var(--border)]">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="group flex items-center gap-3 py-4 hover:text-[var(--accent)]">
              <span className="w-14 shrink-0 text-xs text-[var(--muted)]">
                {item.kind === "note" ? "Note" : minutes.get(item.slug) ? `${minutes.get(item.slug)} min` : "Article"}
              </span>
              <span className="flex-1 text-pretty font-semibold leading-snug">{item.title}</span>
              <span aria-hidden className="text-[var(--accent)] transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
