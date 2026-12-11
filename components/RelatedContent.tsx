import Link from "next/link";
import type { ContentKind, ResolvedRelationships } from "@/lib/relationships";

const KIND_LABEL: Record<ContentKind, string> = {
  lab: "Lab",
  note: "Note",
  post: "Article",
};

const KIND_STYLE: Record<ContentKind, string> = {
  lab: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  note: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  post: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
};

interface Props {
  relationships: ResolvedRelationships;
  compact?: boolean;
}

export default function RelatedContent({ relationships, compact = false }: Props) {
  const items = [...relationships.lab, ...relationships.notes, ...relationships.posts];
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="related-content-heading" className={compact ? "mt-10 space-y-2.5" : "mt-12 space-y-3"}>
      <h2
        id="related-content-heading"
        className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500"
      >
        Related
      </h2>
      <ul className={compact ? "grid gap-2" : "grid gap-2.5"}>
        {items.map((item) => (
          <li key={`${item.kind}:${item.slug}`}>
            <Link
              href={item.href}
              className={`group block rounded-xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark hover:border-gray-300 dark:hover:border-gray-700 transition-colors ${
                compact ? "p-3.5" : "p-4"
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${KIND_STYLE[item.kind]}`}
                >
                  {KIND_LABEL[item.kind]}
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover:text-[var(--accent)] transition-colors">
                  {item.title}
                </span>
              </span>
              {item.summary && (
                <span className="mt-1.5 block text-xs leading-relaxed text-gray-500 dark:text-gray-400 line-clamp-2">
                  {item.summary}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
