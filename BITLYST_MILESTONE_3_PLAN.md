# Bitlyst — Phase 1, Milestone 3 Plan: Cross-Content Internal Linking & Relationships

**Scope:** Connect Articles (`/p/[slug]`), Engineering Lab experiments (`/lab/[slug]`), Engineering Notes (`/notes/[slug]`), and Technical Series (`/series/[slug]`) through explicit, editorially curated relationships with automatic bidirectional discovery — without tag-based cross-type guessing, broken links, or unnecessary abstractions.

---

## 1. Current Architecture Findings

- **Articles (`docs/*.mdx`, `DocMeta`):**
  - No explicit cross-content relationship fields yet.
  - `components/RelatedPosts.tsx` renders up to 3 tag-matched articles under "Read next" (`loadMarkdownDocs()`).
  - `series` + `seriesOrder` connect articles into ordered learning paths in `lib/series.ts`.
- **Engineering Lab (`docs/lab/*.mdx`, `LabMeta`):**
  - Already supports `relatedPosts?: string[]` (article slugs) and renders them on `app/lab/[slug]/page.tsx`.
  - Does not yet support `relatedLab?: string[]` or `relatedNotes?: string[]`, nor does it surface back-references from Articles or Notes.
- **Engineering Notes (`docs/notes/*.mdx`, `NoteMeta`):**
  - Already supports `relatedPosts?: string[]` (article slugs) and renders them on `app/notes/[slug]/page.tsx`.
  - Does not yet support `relatedLab?: string[]` or `relatedNotes?: string[]`, nor does it surface back-references from Articles or Lab experiments.
- **Series (`lib/series.ts`):**
  - `getAllSeries()` currently filters `loadMarkdownDocs()` by `p.series === slug` and sorts by `seriesOrder`.

---

## 2. Proposed Frontmatter Schema

Use explicit, typed slug arrays across all three content types. Every field is **optional** — no item is required to declare relationships.

| Field | Allowed On | Target Collection | Purpose |
| :--- | :--- | :--- | :--- |
| `relatedPosts?: string[]` | Articles, Lab, Notes | `docs/*.mdx` (`/p/[slug]`) | Editorial links to related long-form articles |
| `relatedLab?: string[]` | Articles, Lab, Notes | `docs/lab/*.mdx` (`/lab/[slug]`) | Editorial links to related benchmarks / experiments |
| `relatedNotes?: string[]` | Articles, Lab, Notes | `docs/notes/*.mdx` (`/notes/[slug]`) | Editorial links to related short technical observations |

**Series integration:**
- Keep `series` + `seriesOrder` on Articles as the primary ordered learning path.
- Optionally allow `series?: string` and `seriesOrder?: number` on `LabFrontmatter` (so a benchmark experiment can sit as an ordered part of a series like `under-the-benchmark` if desired), while keeping Notes lightweight and outside ordered series unless explicitly linked via `relatedNotes`.

### Example Frontmatter (Article referencing a Lab experiment and a Note)

```yaml
---
title: "How React.memo Works"
relatedLab:
  - "react-memo-prop-churn"
relatedNotes:
  - "why-inline-objects-break-memo"
---
```

---

## 3. Relationship Resolution Strategy (`lib/relationships.ts`)

Create a single, small, pure helper module `lib/relationships.ts` (zero dependencies) that resolves relationships across `{ posts, lab, notes }`:

```ts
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
```

### Resolution Rules
1. **Explicit forward links:** Resolve `item.relatedPosts`, `item.relatedLab`, and `item.relatedNotes` against published items (`loadMarkdownDocs()`, `loadLabDocs()`, `loadNoteDocs()`).
2. **Automatic bidirectional back-references:**
   - When viewing an **Article** (`slug`): also include any published **Lab** experiment or **Note** whose `relatedPosts` contains `slug`.
   - When viewing a **Lab** experiment (`slug`): also include any published **Article** or **Note** whose `relatedLab` contains `slug`.
   - When viewing a **Note** (`slug`): also include any published **Article** or **Lab** experiment whose `relatedNotes` contains `slug`.
3. **Deduplication & self-reference guard:**
   - Exclude self (`target.kind === source.kind && target.slug === source.slug`).
   - Deduplicate by `${kind}:${slug}` so if both sides declare each other, the link appears **once**.
   - Preserve explicit forward-link order first, followed by back-references sorted by `publishedTime` desc.
4. **No tag-based cross-type guessing:** Cross-content links are 100% editorial (explicit frontmatter + their bidirectional inverses). Existing `RelatedPosts` ("Read next") remains article-to-article only, and excludes any article already shown in the explicit `Related` block to prevent duplicate recommendations.

---

## 4. Bidirectional Relationship Behavior

- **Why bidirectional by default?**
  - **Low maintenance (4–6 hrs/week):** When you publish a new Lab experiment or Note that references an older Article (`relatedPosts: ["javascript-event-loop"]`), you only edit the new file — the older Article automatically surfaces the new Lab experiment or Note on rebuild without requiring you to edit old articles.
  - **Zero asymmetry:** Readers arriving at an older evergreen Article via Google Search immediately discover newer Lab experiments and Notes on the same topic.
- **Draft & archived safety:**
  - Drafts (`draft: true`) are never included in forward or reverse resolution.
  - Archived Lab experiments (`status: "archived"`) are excluded from automatic back-references (since `loadLabDocs()` excludes archived by default), though an explicit `relatedLab` link can still resolve via `loadLabBySlug()` if intentionally referenced.

---

## 5. Rendering Design for Each Content Type

Create one small, shared presentational component `components/RelatedContent.tsx` that accepts `ResolvedRelationships` and renders nothing when all three arrays are empty.

- **On Articles (`app/p/[...slug]/page.tsx`):**
  - Render `<RelatedContent>` between `References` / tags and `RelatedPosts` ("Read next") — only when at least one related Lab experiment, Note, or explicit related Article exists.
  - Subtle type pill (`Lab`, `Note`, `Article`) + title + 1–2 line summary, matching existing card borders (`rounded-xl border border-gray-200/80 dark:border-gray-800`).
  - Articles with no cross-content relationships remain visually 100% unchanged.
- **On Engineering Lab (`app/lab/[slug]/page.tsx`):**
  - Replace the ad-hoc `relatedArticles` block with `<RelatedContent>` so Lab pages cleanly show related Articles, Notes, and other Lab experiments.
- **On Engineering Notes (`app/notes/[slug]/page.tsx`):**
  - Replace the ad-hoc `relatedArticles` block with `<RelatedContent compact />` so Notes stay lightweight while linking cleanly to Articles, Lab experiments, and related Notes.
- **On Series (`app/series/[slug]/page.tsx`):**
  - Preserve existing ordered `parts` rendering; if a Lab experiment joins a series (`series` + `seriesOrder`), link it to `/lab/[slug]` with a subtle `Lab` badge instead of `/p/[slug]`.

---

## 6. Validation & Error Handling

- **Runtime (graceful degradation):** If a frontmatter slug does not resolve to a published item (e.g., typo, draft, or deleted file), `lib/relationships.ts` silently skips it so production pages never crash or render broken `404` links.
- **Test-time (strict enforcement):** A dedicated `bun test` assertion validates every `relatedPosts`, `relatedLab`, and `relatedNotes` slug across all published `docs/`, `docs/lab/`, and `docs/notes/` files — failing CI/local `bun test` on any typo, self-reference, or link to a draft/non-existent slug.

---

## 7. Test Cases (`tests/content.test.ts`)

1. **Forward resolution:** `relatedPosts`, `relatedLab`, and `relatedNotes` resolve to the correct `href` (`/p/...`, `/lab/...`, `/notes/...`) and `kind`.
2. **Bidirectional back-references:** A Lab experiment or Note referencing an Article via `relatedPosts` appears in that Article's resolved relationships without editing the Article.
3. **Deduplication & self-reference:** Mutual links (A → B and B → A) appear once; self-references (A → A) are stripped.
4. **Missing / draft slugs:** Unknown slugs and drafts are silently omitted at runtime.
5. **Article deduplication:** Explicit `relatedPosts` are excluded from `RelatedPosts` ("Read next") tag recommendations.
6. **Live content integrity:** Every explicit relationship slug in published `docs/`, `docs/lab/`, and `docs/notes/` resolves to an existing published item.

---

## 8. Implementation Order

1. **Step 1:** Extend `DocMeta`, `LabFrontmatter`, and `NoteFrontmatter` in `lib/mdSource.ts` with optional `relatedPosts`, `relatedLab`, and `relatedNotes`.
2. **Step 2:** Implement `lib/relationships.ts` (pure resolver accepting `{ posts, lab, notes }` so it is trivially unit-testable with fixtures).
3. **Step 3:** Add comprehensive unit tests in `tests/content.test.ts` and verify `bun test`.
4. **Step 4:** Create `components/RelatedContent.tsx` and wire it into `app/p/[...slug]/page.tsx`, `app/lab/[slug]/page.tsx`, and `app/notes/[slug]/page.tsx` (passing `excludeSlugs` to `RelatedPosts`).
5. **Step 5:** Run `bun test`, `bun run typegen`, targeted Biome checks, and `bun run build`.

---

## 9. Risks & Trade-offs

| Risk / Trade-off | Mitigation |
| :--- | :--- |
| **Repeated filesystem scans during build** | Pass already-loaded `posts`/`lab`/`notes` arrays into `resolveRelationships()` when available, or rely on Next.js static generation (340+ pages currently build in ~12s). |
| **Visual clutter on short Notes** | Use a `compact` variant on `RelatedContent` for Notes and only render when relationships actually exist. |
| **Series complexity** | Keep Series focused on Articles (+ optional Lab experiments) and avoid forcing short Notes into ordered Series. |
