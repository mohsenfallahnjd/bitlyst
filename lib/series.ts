import type { SpriteName } from "@/components/PixelSprite";
import { type DocMeta, loadMarkdownDocs } from "@/lib/mdSource";

/**
 * Post series. A post joins one with frontmatter:
 *   series: "js-plot-twists"
 *   seriesOrder: 1
 * `upcoming` titles are shown as "coming next" so readers know to come back —
 * move a title out of the list once its post is published.
 */
export type Series = {
  name: string;
  description: string;
  upcoming: string[];
  /** pixel mascot from components/PixelSprite.tsx */
  mascot: { sprite: SpriteName; name: string; bio: string };
  /** optional difficulty level matching DifficultyBadge */
  difficulty?: DocMeta["level"];
  /** optional prerequisite article slugs in docs/ */
  prerequisites?: string[];
  /** optional related series keys from SERIES */
  relatedSeries?: string[];
};

const VALID_DIFFICULTIES = new Set<NonNullable<DocMeta["level"]>>(["beginner", "intermediate", "advanced"]);

export const SERIES: Record<string, Series> = {
  "js-plot-twists": {
    name: "JavaScript Plot Twists",
    description: "Real bugs caused by JavaScript doing exactly what the spec says — and nothing you expected.",
    mascot: { sprite: "twisty", name: "Twisty", bio: "Has read the spec. Is still surprised every time." },
    difficulty: "intermediate",
    relatedSeries: ["common-mistakes", "under-the-benchmark"],
    upcoming: ["The birthday that showed up a day early", "The regex that matched every other time"],
  },
  "nextjs-field-notes": {
    name: "Next.js Field Notes",
    description: "Tricks and traps from shipping Next.js App Router apps in production.",
    mascot: { sprite: "scout", name: "Scout", bio: "Takes notes in production so you don't have to." },
    difficulty: "intermediate",
    relatedSeries: ["common-mistakes", "engineering"],
    upcoming: [
      "The redirect() that a try/catch swallowed",
      "The useSearchParams call that blanked half the page in the HTML",
    ],
  },
  "under-the-benchmark": {
    name: "Under the Benchmark",
    description:
      "Same code, wildly different speed. Measured explanations of what the engine and hardware are really doing.",
    mascot: { sprite: "tick", name: "Tick", bio: "Doesn't believe a number until it has run seven times." },
    difficulty: "advanced",
    relatedSeries: ["js-plot-twists", "engineering"],
    upcoming: [],
  },
  "book-bites": {
    name: "Book Bites",
    description:
      "Software books in one sitting: the few ideas worth keeping, how to use them on Monday, and whether to read the whole thing.",
    mascot: { sprite: "folio", name: "Folio", bio: "Reads the whole book. Keeps only the pages you'll actually use." },
    difficulty: "beginner",
    relatedSeries: ["engineering"],
    upcoming: [],
  },
  "common-mistakes": {
    name: "Common Mistakes",
    description:
      "Patterns that look fine in code review until production, the bundler, or an interview question proves otherwise.",
    mascot: { sprite: "oops", name: "Oops", bio: "Has left the same comment on three PRs this week. Politely." },
    difficulty: "intermediate",
    relatedSeries: ["js-plot-twists", "nextjs-field-notes"],
    upcoming: ["The secret that NEXT_PUBLIC_ copied into git"],
  },
  engineering: {
    name: "Engineering",
    description:
      "Ideas behind reliable systems: idempotency, flags, indexes, and the vocabulary seniors expect in design interviews.",
    mascot: {
      sprite: "rivet",
      name: "Rivet",
      bio: "Cares about the diagram on the whiteboard, not the syntax on the screen.",
    },
    difficulty: "intermediate",
    relatedSeries: ["under-the-benchmark", "book-bites"],
    upcoming: ["Deploy is not release", "One trip to the shop with a list"],
  },
  "behind-the-scenes": {
    name: "Behind the Scenes",
    description:
      "How the tools you use every day actually work under the hood — bundlers, runtimes, package managers, and frameworks.",
    mascot: {
      sprite: "lens",
      name: "Lens",
      bio: "Opens the black box just to see which gear actually turns.",
    },
    difficulty: "intermediate",
    relatedSeries: ["under-the-benchmark", "nextjs-field-notes", "engineering"],
    upcoming: ["How Turbopack chunks your code", "Behind the scenes of bun install"],
  },
};

export type SeriesWithParts = Series & { slug: string; parts: DocMeta[] };

/** Every series with its published parts in reading order. */
export function getAllSeries(posts: DocMeta[] = loadMarkdownDocs()): SeriesWithParts[] {
  return Object.entries(SERIES).map(([slug, series]) => ({
    ...series,
    slug,
    parts: posts.filter((p) => p.series === slug).sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0)),
  }));
}

export function getSeries(slug: string, posts?: DocMeta[]): SeriesWithParts | undefined {
  return getAllSeries(posts).find((s) => s.slug === slug);
}

/** Resolve prerequisite article slugs to published articles, skipping unresolved/duplicate slugs. */
export function resolveSeriesPrerequisites(series: Series, posts: DocMeta[] = loadMarkdownDocs()): DocMeta[] {
  if (!series.prerequisites?.length) {
    return [];
  }
  const bySlug = new Map(posts.filter((p) => !p.draft).map((p) => [p.slug, p]));
  const seen = new Set<string>();
  const resolved: DocMeta[] = [];
  for (const slug of series.prerequisites) {
    if (seen.has(slug)) {
      continue;
    }
    seen.add(slug);
    const post = bySlug.get(slug);
    if (post) {
      resolved.push(post);
    }
  }
  return resolved;
}

/** Resolve relatedSeries keys to existing series, skipping self-references, duplicates, and invalid keys. */
export function resolveRelatedSeries(seriesSlug: string, allSeries: SeriesWithParts[]): SeriesWithParts[] {
  const current = allSeries.find((s) => s.slug === seriesSlug);
  if (!current?.relatedSeries?.length) {
    return [];
  }
  const bySlug = new Map(allSeries.map((s) => [s.slug, s]));
  const seen = new Set<string>([seriesSlug]);
  const resolved: SeriesWithParts[] = [];
  for (const key of current.relatedSeries) {
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    const target = bySlug.get(key);
    if (target) {
      resolved.push(target);
    }
  }
  return resolved;
}

/** Strict validator for SERIES configuration (used in tests). */
export function validateSeriesConfig(seriesMap: Record<string, Series>, posts: DocMeta[]): string[] {
  const errors: string[] = [];
  const validPostSlugs = new Set(posts.filter((p) => !p.draft).map((p) => p.slug));
  const validSeriesKeys = new Set(Object.keys(seriesMap));

  for (const [slug, s] of Object.entries(seriesMap)) {
    if (s.difficulty !== undefined && !VALID_DIFFICULTIES.has(s.difficulty)) {
      errors.push(`series:${slug} has invalid difficulty "${String(s.difficulty)}"`);
    }

    if (s.prerequisites) {
      const seenPrereqs = new Set<string>();
      for (const postSlug of s.prerequisites) {
        if (seenPrereqs.has(postSlug)) {
          errors.push(`series:${slug} has duplicate prerequisite "${postSlug}"`);
          continue;
        }
        seenPrereqs.add(postSlug);
        if (!validPostSlugs.has(postSlug)) {
          errors.push(`series:${slug} has unresolved prerequisite "${postSlug}"`);
        }
      }
    }

    if (s.relatedSeries) {
      const seenRelated = new Set<string>();
      for (const key of s.relatedSeries) {
        if (seenRelated.has(key)) {
          errors.push(`series:${slug} has duplicate relatedSeries "${key}"`);
          continue;
        }
        seenRelated.add(key);
        if (key === slug) {
          errors.push(`series:${slug} references itself in relatedSeries`);
          continue;
        }
        if (!validSeriesKeys.has(key)) {
          errors.push(`series:${slug} has unresolved relatedSeries "${key}"`);
        }
      }
    }
  }

  return errors;
}
