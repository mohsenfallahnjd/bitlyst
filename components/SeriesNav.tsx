import Link from "next/link";
import type { DocMeta } from "@/lib/mdSource";
import { getSeries } from "@/lib/series";
import PixelSprite from "./PixelSprite";

export default function SeriesNav({ post, variant = "full" }: { post: DocMeta; variant?: "full" | "compact" }) {
  const series = post.series ? getSeries(post.series) : undefined;
  if (!series) {
    return null;
  }

  const { parts } = series;
  const index = parts.findIndex((p) => p.slug === post.slug);
  const next = parts[index + 1];

  if (variant === "compact") {
    return (
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Part {index + 1} of{" "}
        <Link
          href={`/series/${series.slug}`}
          className="font-medium text-brand-600 dark:text-brand-400 hover:underline underline-offset-2"
        >
          {series.name}
        </Link>
      </p>
    );
  }

  return (
    <section id="series" className="scroll-mt-24 flex items-center gap-4 rounded-xl bg-[var(--accent-soft)] p-5">
      <PixelSprite name={series.mascot.sprite} size={44} className="shrink-0" />
      <div>
        <h2 className="text-sm text-[var(--muted)]">
          <Link className="hover:underline" href={`/series/${series.slug}`}>
            {series.name}
          </Link>{" "}
          · Part {index + 1} of {parts.length}
        </h2>
        <Link
          className="block mt-1 font-semibold leading-snug hover:text-[var(--accent)]"
          href={next ? `/p/${next.slug}` : `/series/${series.slug}`}
        >
          {next ? `Next up · ${next.title}` : "View the full series"} →
        </Link>
      </div>
    </section>
  );
}
