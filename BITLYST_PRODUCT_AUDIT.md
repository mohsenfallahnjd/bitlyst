# Bitlyst — Product & Engineering Audit

**Audit date:** December 11, 2026  
**Repository:** `bitlyst-blog` (https://bitlyst.blog)  
**Scope:** Full inspection of application architecture, content model, UX, SEO, analytics, and alignment with the Bitlyst Product Evolution Strategy.

---

## 1. Current Architecture & Tech Stack

- **Framework:** Next.js `16.5.0` (App Router) with `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`, and `experimental.turbopackRustReactCompiler: true`.
- **UI & Styling:** React `19.3.1`, Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), custom CSS design tokens in `app/globals.css`, light/dark theme with inline FOUC-prevention script, `highlight.js` (`atom-one-dark`).
- **Content Engine:** Local MDX files in `docs/*.mdx` (~99 published evergreen posts) and `docs/news/*.mdx` (1 news brief), parsed with `gray-matter` in `lib/mdSource.ts` and rendered via `next-mdx-remote/rsc` (`remark-gfm`, `rehype-slug`, `rehype-highlight`, custom `lib/rehypeImageSize.ts`).
- **Custom MDX Components (`mdx-components.tsx`):** `<DeepDive>`, `<FlowDiagram>`, `<ParallelFlow>`, `<CodeBlock>`, `<FadeImage>`, heading anchor links.
- **Data & Persistence:**
  - **Postgres + Prisma 7 (`@prisma/adapter-pg`):** Comments and moderation (`/admin`).
  - **Redis:** Views, reactions, rate limiting (`lib/requestGuards.ts`), and reader device sync (`/sync`, `/api/reader-sync`).
  - **Client-side localStorage:** Reading progress (`ReadTracker`, `SeriesProgress`, `ResumeReading`, `ArticleBookmark`).
- **Email / Newsletter:** Resend (`resend` SDK) via `app/api/newsletter/route.ts` with rate limiting (5 req/hr), email validation, and optional Resend topic/interest support.
- **Analytics & Monitoring:** Vercel Analytics (`@vercel/analytics`), Vercel Speed Insights (`@vercel/speed-insights`), Google Tag Manager (`@next/third-parties/google`), custom `/admin` dashboard with `getAdminReport()`.
- **Tooling:** Biome (`@biomejs/biome`) for linting/formatting, TypeScript 7, Bun scripts for syndication (`devto`, `dailydev`, `medium`, `hackernoon`).
- **Testing:** **None.** Zero unit, integration, or E2E test files exist in the repository.

---

## 2. Existing Functionality (Do Not Duplicate)

Many features requested in the strategy **already exist** and are well-engineered:

| Strategy Area | Current Implementation | Status |
| :--- | :--- | :--- |
| **Article Experience** | `app/p/[...slug]/page.tsx` includes `ReadingProgress`, `TOC` (desktop sticky rail + mobile collapsible), reading time, `DifficultyBadge`, `FeaturedBadge`, `SeriesNav`, `PostNav` (prev/next), `RelatedPosts`, `AuthorBio`, `ShareButton`, `ViewCounter`, `Comments`, `PostEngagement`, `ResumeReading`, `ReadTracker`, `PostActionBar`, and `NewsletterForm`. | **Mostly complete** — missing optional `repoUrl` / `demoUrl` / `references` frontmatter & UI. |
| **Series & Learning Paths** | `lib/series.ts`, `app/series/page.tsx`, `app/series/[slug]/page.tsx`, `SeriesNav`, `SeriesProgress` (account-free client-side progress tracking!), mascots, and `upcoming` part previews. Already includes `under-the-benchmark`, `js-plot-twists`, `nextjs-field-notes`, `common-mistakes`, `engineering`, `book-bites`. | **Strong foundation** — missing `difficulty` / `prerequisites` metadata and `relatedSeries` links. |
| **Newsletter** | `components/NewsletterForm.tsx` + `app/api/newsletter/route.ts` backed by Resend (`RESEND_AUDIENCE_ID`, `RESEND_API_KEY`), with rate limiting, validation, and success/error states. | **Implemented** — needs editorial positioning copy ("Bitlyst Engineering Digest") and optional honeypot spam protection. |
| **SEO & Discoverability** | `app/sitemap.ts` (with `MIN_INDEXABLE_POSTS` guard), `app/robots.ts`, `app/rss.xml/route.ts`, `app/llms.txt/route.ts`, `app/llms-full.txt/route.ts`, dynamic OG images (`app/og/route.tsx`), `JsonLd` / `OrgJsonLd` / `BlogPosting` / `BreadcrumbList` / `ProfilePage` / `CollectionPage`, canonical URLs, and legacy `/blog/*` redirects. | **Mature** — needs metadata/copy refresh and sitemap/RSS/llms.txt expansion for new content types. |
| **Short-form Publishing Precedent** | `docs/news/` + `app/news/` + `FreshNewsStrip` already demonstrate a clean multi-collection MDX pattern. | **Reusable pattern** for Engineering Lab & Engineering Notes. |
| **Search & Tags** | `app/search/page.tsx` (`SearchShortcut`), `app/tags/page.tsx`, `app/tags/[tag]/page.tsx`, `LevelFilter`, `TagsFilter`. | **Implemented**. |
| **Admin & Metrics** | `app/admin/page.tsx` with `Overview`, `PostsTable`, and comment moderation. | **Implemented**. |

---

## 3. Missing Functionality & Gaps

1. **Editorial Positioning & Copy Mismatch:**
   - `app/layout.tsx`, `app/page.tsx`, `app/about/page.tsx`, `components/Footer.tsx`, and `app/rss.xml/route.ts` still position Bitlyst as *"Bite-sized JavaScript, React, and Next.js tips / tutorials you can read over coffee"* rather than an independent engineering publication (*"Engineering beyond the surface"*).
   - `app/about/page.tsx` blends author bio and publication identity into one personal intro ("Hi, I'm Mohsen 👋") instead of clearly separating **Bitlyst (the publication)** from **Mohsen Fallahnejad (the author/engineer)**.
2. **Engineering Lab (`/lab`):**
   - Does not exist as a dedicated content collection or route. Currently, benchmark posts live as regular articles in `docs/` under the `under-the-benchmark` series.
   - Missing experiment-specific metadata (`status`, `category`, `repoUrl`, `demoUrl`, `relatedPosts`, `difficulty`) and structured lab index/detail views.
3. **Engineering Notes (`/notes`):**
   - Does not exist. There is no lightweight 100–300 word publishing format with its own distinct, compact presentation, prev/next note navigation, and optional `relatedPost` link.
4. **Homepage Content Discovery & Start Here:**
   - `app/page.tsx` only shows Hero → Newest Post → FreshNewsStrip → Latest 8 Posts → Series → Newsletter.
   - Missing: Explore Topics strip, Engineering Lab highlights, Recent Engineering Notes, and a curated **Start Here** entry point (either `/start-here` or curated pillar sections).
   - Note: `app/about/page.tsx` currently has a "New here? Start with these" section that just slices the 3 newest posts (`[...posts].slice(0, 3)`) rather than curated foundational posts.
5. **Article Frontmatter Extensions:**
   - `DocMeta` in `lib/mdSource.ts` does not yet support `repoUrl`, `demoUrl`, or `references` (though `sources` exists for news).
6. **RSS & `llms.txt` Coverage:**
   - `app/rss.xml/route.ts` only includes `loadMarkdownDocs()` — it omits news, and will need to include Engineering Lab and Engineering Notes as they launch.
7. **Automated Testing:**
   - No test runner or tests exist for content loaders (`lib/mdSource.ts`, `lib/series.ts`, `lib/tags.ts`), sitemap generation, or API guards.

---

## 4. Technical Limitations, Risks & Strategic Challenges

### Technical Constraints
- **Next.js 16 Cache Components (`cacheComponents: true`):**
  - Route segment configs (`revalidate`, `dynamic`, `runtime`) are disallowed.
  - Reading `new Date()` / `Date.now()` outside `"use cache"` or `await connection()` breaks prerendering.
  - Pages reading `params`/`searchParams` must have a `loading.tsx` or `<Suspense>` boundary.
  - `outputFileTracingIncludes` in `next.config.mjs` must be updated if any API routes read new content directories (`docs/lab/`, `docs/notes/`).
- **URL Preservation:** All existing `/p/[...slug]`, `/posts`, `/series/[slug]`, `/tags/[tag]`, and `/news/[slug]` URLs must remain untouched.

### Strategic Challenges to the Spec (Recommendations)
1. **Do not duplicate `News` and `Notes` in top navigation:** Adding `Lab`, `Notes`, `Start Here` alongside `Posts`, `News`, `Series`, `Topics`, `About` would crowd the minimalist header (especially on mobile). **Recommendation:** Keep header to 5 clean items: `Articles` (`/posts`), `Lab` (`/lab`), `Notes` (`/notes`), `Series` (`/series`), `About` (`/about`), and move `Topics` (`/tags`) and `News` (`/news`) to the homepage/footer (or fold `News` into `Notes` over time).
2. **Don't migrate existing `under-the-benchmark` posts out of `/p/[slug]`:** Moving existing benchmark articles would break URLs and SEO equity. Keep existing `/p/*` posts where they are, and use `/lab` for new structured experiments (and optionally cross-link existing benchmark posts from `/lab`).
3. **Skip a complex interactive playground framework:** Interactive tools (Event Loop Visualizer, etc.) should remain P3 and be built as standalone, zero-dependency React client components only after the core publication structure is live.
4. **Newsletter:** Resend is already integrated and working. No new paid provider is needed; focus on copy positioning ("Bitlyst Engineering Digest"), honeypot spam field, and clear consent/unsubscribe wording.
