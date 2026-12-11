# Bitlyst — Phase 1 Implementation Plan

**Scope:** Introduce **Engineering Lab** (`/lab`) and **Engineering Notes** (`/notes`), connect content types via internal linking, evolve the homepage and navigation, and enhance Technical Series — without building a CMS, adding dependencies, or breaking existing URLs.

---

## 1. Current Architecture Findings

An inspection of `lib/mdSource.ts`, `lib/series.ts`, `lib/tags.ts`, `lib/llmsTxt.ts`, `app/sitemap.ts`, `app/rss.xml/route.ts`, `app/p/[...slug]/page.tsx`, and `app/news/` reveals a clean, extensible foundation:

1. **Multi-collection MDX already exists:** `lib/mdSource.ts` already supports two separate top-level collections (`docs/*.mdx` for evergreen articles and `docs/news/*.mdx` for news briefs) using shared directory-scanning (`loadDocsFromDir`), slug-safe single-file loading (`loadDocBySlugFromDir`), and `gray-matter` parsing (`parseDoc`).
2. **Slug & safety invariants:** Only top-level `.md`/`.mdx` files in a collection directory are published (`path.basename(slug) !== slug` rejects `_archive/*` and `../` traversal). Drafts (`draft: true`) are filtered out at load time.
3. **MDX rendering pipeline:** Both `app/p/[...slug]/page.tsx` and `app/news/[slug]/page.tsx` render via `MDXRemote` (`next-mdx-remote/rsc`) with `remark-gfm`, `remark-frontmatter`, `remark-mdx-frontmatter`, `rehype-slug`, `rehype-highlight`, `rehype-image-size`, and `useMDXComponents()` (`<DeepDive>`, `<FlowDiagram>`, `<ParallelFlow>`, `<CodeBlock>`, `<FadeImage>`).
4. **Next.js 16 Cache Components (`cacheComponents: true`):**
   - Dynamic routes reading `params` require a sibling `loading.tsx` (or `<Suspense>` boundary) to avoid "URL data outside of Suspense" warnings.
   - No `revalidate`/`dynamic`/`runtime` route segment configs are allowed.
   - Pages must not call server-side stats (`getPostStats()`); client stats load via `useStats()`.
5. **Discovery & SEO pipelines:**
   - `app/sitemap.ts` aggregates static routes, posts, news, indexable topics (`count >= MIN_INDEXABLE_POSTS`), and non-empty series.
   - `app/rss.xml/route.ts` currently only emits `loadMarkdownDocs()`.
   - `lib/llmsTxt.ts` emits `llms.txt` (posts, news, series, topics) and `llms-full.txt` (posts).
6. **Series & Topics:** `lib/series.ts` defines a static `SERIES` registry with `name`, `description`, `upcoming`, and `mascot`. `lib/tags.ts` derives topics dynamically from post tags.

---

## 2. Proposed Content Architecture

### Core Design Principle: Directory-per-Collection, Shared MDX Core, Typed Per-Collection Loaders

Rather than forcing Articles, Lab Experiments, and Engineering Notes into a single bloated `DocMeta` interface or building a generic CMS layer, we follow the exact pattern already proven by `docs/news/`:

- **Storage:**
  - `docs/*.mdx` — Evergreen Articles (`/p/[slug]`) — **unchanged**.
  - `docs/news/*.mdx` — News Briefs (`/news/[slug]`) — **unchanged**.
  - `docs/lab/*.mdx` — **Engineering Lab** (`/lab/[slug]`).
  - `docs/notes/*.mdx` — **Engineering Notes** (`/notes/[slug]`).
- **Typed Models (`lib/mdSource.ts`):**
  - Keep `DocMeta` for articles/news intact.
  - Add `LabMeta` (extending a shared base or composing common fields) with lab-specific fields: `category`, `status` (`"active" | "completed" | "archived"`), `level`, `repoUrl`, `demoUrl`, `relatedPosts` (`string[]` of article slugs), and `references`.
  - Add `NoteMeta` with lightweight fields: `title`, `slug`, `summary`, `category`, `tags`, `publishedTime`, `modifiedTime`, `relatedPost` (`string` article slug), `draft`, `content`, `readingTime`.
  - Expose `loadLabDocs()`, `loadLabBySlug(slug)`, `loadNoteDocs()`, and `loadNoteBySlug(slug)` backed by the existing `loadDocsFromDir` / `loadDocBySlugFromDir` safety rules.
- **Validation:**
  - Validate `status` against `"active" | "completed" | "archived"` (defaulting safely to `"completed"`).
  - Validate `relatedPosts` / `relatedPost` slugs in unit tests (`tests/content.test.ts`) so broken cross-links fail `bun test` before deploy.
- **Rendering:**
  - **Engineering Lab (`/lab/[slug]`):** Full editorial layout reusing `MDXRemote`, `useMDXComponents()`, `TOC`, `ReadingProgress`, `ShareButton`, `DifficultyBadge`, `NewsletterForm`, plus a structured experiment metadata strip (Status badge, Category, Difficulty, Repository & Live Demo buttons, Related Articles, and References).
  - **Engineering Notes (`/notes/[slug]`):** Visually distinct, compact single-column layout (no hero cover requirement, no sidebar TOC, no comment system overhead initially), featuring a subtle `Engineering Note` badge, publication date, tags, MDX body, optional "Related article" card, and Previous/Next Note navigation.
- **SEO & Discovery:**
  - Add `/lab`, `/lab/[slug]`, `/notes`, and `/notes/[slug]` to `app/sitemap.ts` (noindex `/lab` or `/notes` index only if 0 items, or ship Milestone 1 & 2 with at least 1 real item each).
  - Include Lab experiments and Notes in `app/rss.xml/route.ts` (sorted chronologically with articles) and `lib/llmsTxt.ts`.
  - Emit `TechArticle` + `BreadcrumbList` JSON-LD on `/lab/[slug]`, and `BlogPosting` + `BreadcrumbList` JSON-LD on `/notes/[slug]`.
- **Relationship with Existing Articles, Series & Topics:**
  - Existing `under-the-benchmark` articles stay at `/p/[slug]` (zero URL changes).
  - Lab experiments can link to related `/p/[slug]` articles via `relatedPosts`.
  - Notes can link to a deeper `/p/[slug]` article via `relatedPost`.
  - Articles remain the primary driver of `/tags/[tag]` and `/series/[slug]` in Phase 1 (avoiding mixing 150-word notes into long-form topic counts until needed).

---

## 3. Frontmatter Examples

### Engineering Lab (`docs/lab/<slug>.mdx`)

```yaml
---
title: "Does React.memo Actually Help Under Frequent Prop Churn?"
seoTitle: "React.memo Benchmark: Prop Churn vs Re-render Cost"
summary: "Measuring memoization overhead against render cost across 1,000 list items in React 19."
category: "React Internals"
status: "completed" # active | completed | archived
level: "intermediate" # beginner | intermediate | advanced
publishedTime: "2026-12-15"
modifiedTime: "2026-12-15"
cover: "/assets/lab-react-memo-cover.jpg"
coverAlt: "Benchmark comparison chart of memoized vs unmemoized renders"
tags: ["React", "Performance", "Benchmarks"]
repoUrl: "https://github.com/mohsenfallahnjd/bitlyst-lab-react-memo"
demoUrl: "https://bitlyst-lab-react-memo.vercel.app"
relatedPosts:
  - "react-memo-usememo-usecallback"
  - "react-fiber-explained"
references:
  - label: "React Docs — memo"
    url: "https://react.dev/reference/react/memo"
---
```

### Engineering Note (`docs/notes/<slug>.mdx`)

```yaml
---
title: "Why queueMicrotask Runs Before requestAnimationFrame"
summary: "Microtasks drain at the end of the current turn, before the browser ever reaches the rendering pipeline."
category: "Browser Internals"
publishedTime: "2026-12-14"
tags: ["JavaScript", "Event Loop"]
relatedPost: "javascript-event-loop"
---
```

---

## 4. URL Structure

| Content Type | Index Route | Detail Route | Existing / New |
| :--- | :--- | :--- | :--- |
| Evergreen Articles | `/posts` | `/p/[...slug]` | Existing (preserved) |
| News Briefs | `/news` | `/news/[slug]` | Existing (preserved) |
| **Engineering Lab** | **`/lab`** | **`/lab/[slug]`** | **New (Milestone 1)** |
| **Engineering Notes** | **`/notes`** | **`/notes/[slug]`** | **New (Milestone 2)** |
| Technical Series | `/series` | `/series/[slug]` | Existing (enhanced in Milestone 5) |
| Topics | `/tags` | `/tags/[tag]` | Existing (preserved) |

---

## 5. Implementation Milestones

### Milestone 1 — Engineering Lab Content Model & Rendering *(Recommended First)*
- **Goal:** Ship `/lab` and `/lab/[slug]` with `LabMeta`, `loadLabDocs()`, `loadLabBySlug()`, `loading.tsx`, JSON-LD, sitemap/RSS/`llms.txt` integration, and 1 real flagship experiment.
- **Dependencies:** None (builds directly on Phase 0).

### Milestone 2 — Engineering Notes Content Model & Rendering
- **Goal:** Ship `/notes` and `/notes/[slug]` with `NoteMeta`, `loadNoteDocs()`, `loadNoteBySlug()`, `loading.tsx`, compact feed UI, prev/next note navigation, JSON-LD, sitemap/RSS/`llms.txt` integration, and 2–3 real initial notes.
- **Dependencies:** None (can follow Milestone 1 cleanly).

### Milestone 3 — Cross-Content Internal Linking & Relationships
- **Goal:** Wire bidirectional discovery between Articles, Lab Experiments, and Notes:
  - Lab detail page renders linked `relatedPosts` cards.
  - Note detail page renders linked `relatedPost` card.
  - Article page (`app/p/[...slug]/page.tsx`) optionally surfaces any Lab experiments or Notes that reference it (computed statically at build time from `loadLabDocs()` / `loadNoteDocs()`).
- **Dependencies:** Milestones 1 & 2.

### Milestone 4 — Homepage & Navigation Evolution
- **Goal:** Update `components/NavLinks.tsx` to `Articles`, `Lab`, `Notes`, `Series`, `About` (keeping `Topics` and `News` in homepage/footer so the header stays single-row on mobile). Update `app/page.tsx` to surface: Hero → Featured Investigation → Explore Topics strip → Engineering Lab highlights → Latest Articles → Recent Engineering Notes → Technical Series → Newsletter.
- **Dependencies:** Milestones 1 & 2 (so `/lab` and `/notes` are live with real content before linking them in primary navigation).

### Milestone 5 — Technical Series Enhancements
- **Goal:** Add optional `difficulty`, `prerequisites`, and `relatedSeries` to `lib/series.ts` and render them cleanly on `app/series/page.tsx` and `app/series/[slug]/page.tsx`.
- **Dependencies:** None (independent, cleanly placed at the end of Phase 1).

---

## 6. Acceptance Criteria

### Milestone 1 — Engineering Lab
- **Expected Behavior:** `/lab` lists experiments with status badge, category, difficulty, summary, and quick links to GitHub/demo. `/lab/[slug]` renders full MDX with TOC, reading progress, metadata strip, and References.
- **Files Likely to Change:** `lib/mdSource.ts`, `app/lab/page.tsx`, `app/lab/[slug]/page.tsx`, `app/lab/[slug]/loading.tsx`, `app/sitemap.ts`, `app/rss.xml/route.ts`, `lib/llmsTxt.ts`, `tests/content.test.ts`, plus 1 `docs/lab/*.mdx` experiment.
- **Tests Required:** Fixture tests for `LabMeta` parsing, status defaults, draft exclusion, path-traversal rejection, and sitemap inclusion.
- **SEO Requirements:** Canonical URLs, `TechArticle` + `BreadcrumbList` JSON-LD, OG/Twitter metadata, sitemap + RSS + `llms.txt` entries.
- **Responsive UI:** Single-column mobile, two-column with sticky TOC rail on `xl+` matching `/p/[...slug]`.
- **Potential Regressions:** Turbopack dynamic file tracing warning if `loadDocsFromDir` is called dynamically; verify `bun run build` stays clean and static.

### Milestone 2 — Engineering Notes
- **Expected Behavior:** `/notes` displays a compact, chronological stream of short notes; `/notes/[slug]` renders the note with prev/next navigation and share button.
- **Files Likely to Change:** `lib/mdSource.ts`, `app/notes/page.tsx`, `app/notes/[slug]/page.tsx`, `app/notes/[slug]/loading.tsx`, `app/sitemap.ts`, `app/rss.xml/route.ts`, `lib/llmsTxt.ts`, `tests/content.test.ts`, plus initial `docs/notes/*.mdx` notes.
- **Tests Required:** Fixture tests for `NoteMeta` parsing, chronological sorting, draft exclusion, and sitemap inclusion.
- **SEO Requirements:** Canonical URLs, `BlogPosting` + `BreadcrumbList` JSON-LD, OG/Twitter metadata, sitemap + RSS + `llms.txt` entries.
- **Responsive UI:** Comfortable reading width (`max-w-[42rem]`), clean mobile typography, visually distinct from long-form articles.
- **Potential Regressions:** Ensure empty `docs/notes/` directory does not break builds.

### Milestone 3 — Internal Linking & Relationships
- **Expected Behavior:** Lab experiments display related articles; Notes display their linked article; Articles automatically surface referencing Lab experiments or Notes when present.
- **Files Likely to Change:** `app/lab/[slug]/page.tsx`, `app/notes/[slug]/page.tsx`, `app/p/[...slug]/page.tsx`, `tests/content.test.ts`.
- **Tests Required:** Verify every `relatedPosts` / `relatedPost` slug in `docs/lab/` and `docs/notes/` resolves to an existing published article.
- **SEO Requirements:** Valid internal `<Link>` elements with descriptive anchor text; no broken links.
- **Responsive UI:** Compact card layout on mobile and desktop; articles with no referencing lab/notes remain visually unchanged.
- **Potential Regressions:** Performance overhead if loading all docs repeatedly — pass loaded arrays where needed.

### Milestone 4 — Homepage & Navigation Evolution
- **Expected Behavior:** Header displays 5 clean items (`Articles`, `Lab`, `Notes`, `Series`, `About`); homepage surfaces Topics, Lab highlights, Latest Articles, Recent Notes, Series, and Newsletter without crowding.
- **Files Likely to Change:** `components/NavLinks.tsx`, `app/page.tsx`, `components/Footer.tsx`.
- **Tests Required:** `bun run typegen`, `bun run build`, and `bun test` pass.
- **SEO Requirements:** Homepage remains statically prerendered (`○`), no server-side stats calls, no broken links.
- **Responsive UI:** Header remains single-row on 360px+ mobile screens; homepage sections maintain generous whitespace.
- **Potential Regressions:** Mobile header wrapping if nav labels are too wide — test at 375px viewport.

### Milestone 5 — Technical Series Enhancements
- **Expected Behavior:** Series index and detail pages display optional `difficulty`, `prerequisites`, and `relatedSeries` links.
- **Files Likely to Change:** `lib/series.ts`, `app/series/page.tsx`, `app/series/[slug]/page.tsx`, `tests/content.test.ts`.
- **Tests Required:** Verify all `relatedSeries` slugs in `SERIES` resolve to valid keys in `SERIES`.
- **SEO Requirements:** Preserve existing `CollectionPage` JSON-LD and canonical URLs.
- **Responsive UI:** Metadata badges wrap cleanly on small screens.
- **Potential Regressions:** Existing `SeriesProgress` and `SeriesNav` must continue working identically.

---

## 7. Risks & Trade-offs

| Risk / Trade-off | Mitigation |
| :--- | :--- |
| **Thin pages at launch** (`/lab` or `/notes` with 0 items) | Ship Milestone 1 with at least 1 real experiment and Milestone 2 with 2–3 real notes before adding them to primary nav in Milestone 4. |
| **Header clutter on mobile** | Cap top nav at 5 items (`Articles`, `Lab`, `Notes`, `Series`, `About`) and keep `Topics` and `News` in the homepage/footer. |
| **Duplicating MDX rendering boilerplate** | Keep `remarkPlugins`/`rehypePlugins` config in a tiny shared constant in `lib/mdxOptions.ts` (optional, only if 3+ routes repeat it) rather than building a heavy renderer abstraction. |
| **Breaking existing SEO equity** | Never move existing `docs/*.mdx` posts out of `/p/[slug]`; cross-link them from `/lab` and `/notes` instead. |

---

## 8. Recommended First Implementation Milestone

Start with **Milestone 1: Engineering Lab Content Model & Rendering**.

- It is the highest-priority differentiator in the publication strategy.
- It establishes the clean multi-collection pattern (`LabMeta`, `loadLabDocs`, `app/lab/*`, sitemap/RSS/`llms.txt` integration) that Milestone 2 (Engineering Notes) will mirror directly.
- It requires zero changes to existing article URLs or navigation until the first experiment is live and verified.
