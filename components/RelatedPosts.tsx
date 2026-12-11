import type { DocMeta } from "@/lib/mdSource";
import { loadMarkdownDocs, toSummary } from "@/lib/mdSource";
import PostCard from "./PostCard";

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
  excludeSlugs,
  allPosts,
}: {
  current: DocMeta;
  excludeSlugs?: string[];
  allPosts?: DocMeta[];
}) {
  const related = getRelatedPosts(current, allPosts ?? loadMarkdownDocs(), { excludeSlugs });
  if (related.length === 0) {
    return null;
  }

  return (
    <section className="mt-14">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">Read next</h2>
      <div>
        {related.map((p) => (
          <PostCard key={p.slug} post={toSummary(p)} />
        ))}
      </div>
    </section>
  );
}
