import type { DocMeta, LabMeta, NoteMeta } from "@/lib/mdSource";

export type ContentKind = "post" | "lab" | "note";

export type RelatedItem = {
  kind: ContentKind;
  slug: string;
  title: string;
  summary?: string;
  href: string;
};

export type ResolvedRelationships = {
  posts: RelatedItem[];
  lab: RelatedItem[];
  notes: RelatedItem[];
};

export type ContentCollections = {
  posts: DocMeta[];
  lab: LabMeta[];
  notes: NoteMeta[];
};

type Linkable = {
  slug: string;
  title: string;
  summary?: string;
  publishedTime?: string;
  publishOrder?: number;
  draft?: boolean;
  relatedPosts?: string[];
  relatedLab?: string[];
  relatedNotes?: string[];
};

function compareByDateDesc(a: Linkable, b: Linkable): number {
  return (
    new Date(b.publishedTime ?? "").getTime() - new Date(a.publishedTime ?? "").getTime() ||
    (b.publishOrder ?? 0) - (a.publishOrder ?? 0) ||
    a.slug.localeCompare(b.slug)
  );
}

function toRelatedItem(kind: ContentKind, item: Linkable): RelatedItem {
  const prefix = kind === "post" ? "/p" : kind === "lab" ? "/lab" : "/notes";
  return {
    kind,
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    href: `${prefix}/${item.slug}`,
  };
}

/**
 * Resolve explicit forward relationships and automatic bidirectional back-references.
 * Only published, non-archived items are eligible for recommendations.
 * Never includes the source item itself and deduplicates by `kind:slug`.
 */
export function resolveRelationships(
  source: { kind: ContentKind; slug: string },
  collections: ContentCollections
): ResolvedRelationships {
  const eligiblePosts = collections.posts.filter((p) => !p.draft);
  const eligibleLab = collections.lab.filter((e) => !e.draft && e.status !== "archived");
  const eligibleNotes = collections.notes.filter((n) => !n.draft);

  const postBySlug = new Map(eligiblePosts.map((p) => [p.slug, p]));
  const labBySlug = new Map(eligibleLab.map((e) => [e.slug, e]));
  const noteBySlug = new Map(eligibleNotes.map((n) => [n.slug, n]));

  const sourceDoc: Linkable | undefined =
    source.kind === "post"
      ? postBySlug.get(source.slug)
      : source.kind === "lab"
        ? collections.lab.find((e) => !e.draft && e.slug === source.slug)
        : noteBySlug.get(source.slug);

  const seen = new Set<string>([`${source.kind}:${source.slug}`]);
  const result: ResolvedRelationships = { posts: [], lab: [], notes: [] };

  const add = (kind: ContentKind, item: Linkable | undefined) => {
    if (!item) {
      return;
    }
    const key = `${kind}:${item.slug}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    const entry = toRelatedItem(kind, item);
    if (kind === "post") {
      result.posts.push(entry);
    } else if (kind === "lab") {
      result.lab.push(entry);
    } else {
      result.notes.push(entry);
    }
  };

  // 1. Explicit forward relationships (preserving authored order)
  if (sourceDoc) {
    for (const slug of sourceDoc.relatedPosts ?? []) {
      add("post", postBySlug.get(slug));
    }
    for (const slug of sourceDoc.relatedLab ?? []) {
      add("lab", labBySlug.get(slug));
    }
    for (const slug of sourceDoc.relatedNotes ?? []) {
      add("note", noteBySlug.get(slug));
    }
  }

  // 2. Automatic bidirectional back-references (sorted by publishedTime desc)
  const reverseField = source.kind === "post" ? "relatedPosts" : source.kind === "lab" ? "relatedLab" : "relatedNotes";

  const collectReverse = <T extends Linkable>(kind: ContentKind, items: T[]) => {
    const matches = items.filter((item) => (item[reverseField] ?? []).includes(source.slug)).sort(compareByDateDesc);
    for (const item of matches) {
      add(kind, item);
    }
  };

  collectReverse("post", eligiblePosts);
  collectReverse("lab", eligibleLab);
  collectReverse("note", eligibleNotes);

  return result;
}

/**
 * Strict editorial integrity validator for tests.
 * Reports missing, draft, archived, self-referencing, or duplicate slugs.
 */
export function validateRelationships(collections: ContentCollections): string[] {
  const errors: string[] = [];

  const validPosts = new Set(collections.posts.filter((p) => !p.draft).map((p) => p.slug));
  const validLab = new Set(collections.lab.filter((e) => !e.draft && e.status !== "archived").map((e) => e.slug));
  const validNotes = new Set(collections.notes.filter((n) => !n.draft).map((n) => n.slug));

  const checkItem = (kind: ContentKind, item: Linkable) => {
    const checkField = (
      fieldName: "relatedPosts" | "relatedLab" | "relatedNotes",
      targetKind: ContentKind,
      validSet: Set<string>
    ) => {
      const slugs = item[fieldName];
      if (!slugs || slugs.length === 0) {
        return;
      }
      const seen = new Set<string>();
      for (const slug of slugs) {
        if (seen.has(slug)) {
          errors.push(`${kind}:${item.slug} has duplicate ${fieldName} slug "${slug}"`);
          continue;
        }
        seen.add(slug);
        if (targetKind === kind && slug === item.slug) {
          errors.push(`${kind}:${item.slug} references itself in ${fieldName}`);
          continue;
        }
        if (!validSet.has(slug)) {
          errors.push(`${kind}:${item.slug} has unresolved ${fieldName} slug "${slug}"`);
        }
      }
    };

    checkField("relatedPosts", "post", validPosts);
    checkField("relatedLab", "lab", validLab);
    checkField("relatedNotes", "note", validNotes);
  };

  for (const post of collections.posts.filter((p) => !p.draft)) {
    checkItem("post", post);
  }
  for (const exp of collections.lab.filter((e) => !e.draft)) {
    checkItem("lab", exp);
  }
  for (const note of collections.notes.filter((n) => !n.draft)) {
    checkItem("note", note);
  }

  return errors;
}
