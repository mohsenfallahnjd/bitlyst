# Bitlyst — Prioritized Implementation Plan

This plan translates the **Bitlyst Product Evolution Strategy** and `BITLYST_PRODUCT_AUDIT.md` into small, independent, verifiable increments that respect Next.js 16 Cache Components, preserve all existing URLs, and stay sustainable within 4–6 hours/week.

---

## P0: Essential Foundation (Editorial Positioning, About, Article & Homepage Discovery)

### P0.1 — Editorial Positioning & Site Metadata Refresh
- **Description:** Update global title, description, tagline ("Engineering beyond the surface."), Open Graph/Twitter metadata, RSS channel metadata, and footer copy to reflect Bitlyst's independent engineering publication identity.
- **User Value:** First-time visitors and search engines immediately recognize Bitlyst as a deep, evidence-driven engineering publication rather than a generic tips blog.
- **Technical Approach:** Update `app/layout.tsx`, `components/Footer.tsx`, `app/rss.xml/route.ts`, and `app/page.tsx` hero copy.
- **Dependencies:** None.
- **Estimated Effort:** 1–2 hours.
- **Acceptance Criteria:**
  - Global metadata, RSS feed, and homepage hero reflect the new tagline and editorial description.
  - `bun run typegen` and `bun run check` pass.

### P0.2 — About Page & Author Positioning
- **Description:** Refactor `app/about/page.tsx` to clearly separate **Bitlyst (the publication)** — mission, editorial philosophy, four pillars — from **Mohsen Fallahnejad (the author)** — engineering focus, links to GitHub/LinkedIn/X/Website, and featured-in outlets. Replace the naive "Start with these" (latest 3 posts) with a link to curated entry points.
- **User Value:** Builds technical credibility and gives engineers a clear reason to trust and follow the publication.
- **Technical Approach:** Edit `app/about/page.tsx` using existing design tokens and `ProfilePage` JSON-LD; do not invent credentials or experience.
- **Dependencies:** P0.1.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Distinct sections for "About Bitlyst", "Editorial Philosophy", and "About the Author".
  - Responsive on mobile/tablet/desktop; passes typecheck and lint.

### P0.3 — Article Experience Enhancements (Repo, Demo & References)
- **Description:** Extend `DocMeta` in `lib/mdSource.ts` with optional `repoUrl`, `demoUrl`, and `references` (`{ label: string; url: string }[]`). Render subtle, high-signal action links in the article header and a clean "References" section at the bottom of `app/p/[...slug]/page.tsx`.
- **User Value:** Makes technical investigations and reproducible articles immediately actionable with direct links to source code, live demos, and specs.
- **Technical Approach:** Update `DocMeta` and `parseDoc` in `lib/mdSource.ts`; render conditionally in `app/p/[...slug]/page.tsx` only when frontmatter fields are present.
- **Dependencies:** None.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Existing ~99 articles render identically with zero regressions.
  - Articles with `repoUrl`, `demoUrl`, or `references` display them cleanly with `rel="noopener noreferrer"` and accessible labels.

### P0.4 — Baseline Test Suite for Content & SEO
- **Description:** Add a lightweight test suite (using `bun test`) covering `lib/mdSource.ts`, `lib/series.ts`, `lib/tags.ts`, and sitemap/slug invariants.
- **User Value:** Prevents accidental broken slugs, frontmatter regressions, or SEO drops as new content collections are added.
- **Technical Approach:** Add `tests/` with `bun test` script in `package.json` (zero new dependencies).
- **Dependencies:** None.
- **Estimated Effort:** 1.5 hours.
- **Acceptance Criteria:**
  - `bun test` runs in <2s and verifies post loading, draft filtering, series ordering, and tag counts.

---

## P1: High-Value Publication Features (Engineering Lab, Engineering Notes, Homepage & Series)

### P1.1 — Engineering Lab (`/lab` & `/lab/[slug]`)
- **Description:** Introduce `docs/lab/*.mdx` as a dedicated content collection for reproducible experiments, benchmarks, and investigations.
- **User Value:** Differentiates Bitlyst with evidence-based, reproducible engineering studies that developers bookmark and reference.
- **Technical Approach:**
  - Add `LabMeta` and `loadLabDocs()` / `loadLabBySlug()` in `lib/mdSource.ts` (fields: `title`, `slug`, `summary`, `category`, `publishedTime`, `modifiedTime`, `status` [`active` | `completed` | `archived`], `level`, `cover`, `coverAlt`, `tags`, `repoUrl`, `demoUrl`, `relatedPosts`, `references`).
  - Create `app/lab/page.tsx`, `app/lab/[slug]/page.tsx`, and `app/lab/[slug]/loading.tsx` (for Cache Components Suspense).
  - Reuse `MDXRemote`, `useMDXComponents()`, `TOC`, `ReadingProgress`, `ShareButton`, and `NewsletterForm`.
  - Add `/lab` and `/lab/[slug]` to `app/sitemap.ts`, `app/rss.xml/route.ts`, and `lib/llmsTxt.ts`.
  - Publish 1 initial flagship experiment to validate the full template (Question → Background → Hypothesis → Methodology → Implementation → Results → Analysis → Conclusion → References).
- **Dependencies:** P0.3, P0.4.
- **Estimated Effort:** 4–6 hours.
- **Acceptance Criteria:**
  - `/lab` lists experiments with status, category, difficulty, and links to GitHub/demo.
  - `/lab/[slug]` renders full MDX with JSON-LD (`TechArticle` + `BreadcrumbList`), OG metadata, and related articles.
  - Sitemap and RSS include published experiments.

### P1.2 — Engineering Notes (`/notes` & `/notes/[slug]`)
- **Description:** Introduce `docs/notes/*.mdx` for lightweight 100–300 word technical observations with a compact, feed-like index and individual shareable URLs.
- **User Value:** Enables consistent weekly publishing (within the 4–6 hr budget) and gives readers quick, high-signal engineering takeaways.
- **Technical Approach:**
  - Add `NoteMeta` and `loadNoteDocs()` / `loadNoteBySlug()` in `lib/mdSource.ts` (fields: `title`, `slug`, `summary`, `category`, `tags`, `publishedTime`, `relatedPost`).
  - Create `app/notes/page.tsx`, `app/notes/[slug]/page.tsx`, and `app/notes/[slug]/loading.tsx`.
  - Visually distinct from long-form articles: tighter typography, no hero cover requirement, previous/next note navigation, and a direct link to any `relatedPost`.
  - Add `/notes` and `/notes/[slug]` to `app/sitemap.ts`, `app/rss.xml/route.ts`, and `lib/llmsTxt.ts`.
- **Dependencies:** P0.4.
- **Estimated Effort:** 3–4 hours.
- **Acceptance Criteria:**
  - `/notes` displays a clean chronological stream of short observations.
  - `/notes/[slug]` has shareable URL, SEO metadata, prev/next note links, and optional related article card.

### P1.3 — Homepage & Navigation Evolution
- **Description:** Evolve `app/page.tsx` and `components/NavLinks.tsx` to surface all publication pillars cleanly without crowding the page.
- **User Value:** New and returning visitors immediately see Bitlyst's depth: featured investigation, topics, Engineering Lab, latest articles, Engineering Notes, technical series, and newsletter.
- **Technical Approach:**
  - Update `components/NavLinks.tsx` to: `Articles` (`/posts`), `Lab` (`/lab`), `Notes` (`/notes`), `Series` (`/series`), `About` (`/about`).
  - Update `app/page.tsx` layout: Hero → Featured Investigation → Explore Topics strip → Engineering Lab highlights (top 2–3) → Latest Articles → Recent Engineering Notes (top 3–4) → Technical Series → Newsletter.
  - Keep homepage fully static (no server-side stats calls).
- **Dependencies:** P1.1, P1.2.
- **Estimated Effort:** 3 hours.
- **Acceptance Criteria:**
  - Clean editorial hierarchy on mobile and desktop; no dashboard clutter.
  - All existing routes remain accessible; header stays single-row on mobile.

### P1.4 — Technical Series & Learning Paths Enhancements
- **Description:** Enrich `lib/series.ts` and `app/series/[slug]/page.tsx` with `difficulty`, `prerequisites`, and `relatedSeries` fields.
- **User Value:** Helps readers choose the right learning path and understand what they need to know before starting.
- **Technical Approach:** Extend `Series` type in `lib/series.ts`; render metadata badges and a "Related series" section on `app/series/[slug]/page.tsx`. Existing `SeriesProgress` and `SeriesNav` are preserved.
- **Dependencies:** None.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Series landing pages display difficulty, prerequisites (when set), and related series links.

---

## P2: Audience, Discovery & Engagement

### P2.1 — Curated "Start Here" Page (`/start-here`)
- **Description:** Create a curated entry point organized by the four editorial pillars (JavaScript & Frontend Internals, Frontend Architecture, Engineering Practices, AI in Software Development) with hand-picked articles and series.
- **User Value:** Gives new readers a guided path through ~100+ posts instead of an overwhelming chronological archive.
- **Technical Approach:** Static data config in `lib/startHere.ts` referencing verified post/series slugs + `app/start-here/page.tsx` + add to `app/sitemap.ts` and link from About & Homepage.
- **Dependencies:** P1.3, P1.4.
- **Estimated Effort:** 2–3 hours.
- **Acceptance Criteria:**
  - `/start-here` renders curated recommendations per pillar with zero broken links (verified by test).

### P2.2 — Newsletter Positioning & Spam Hardening ("Bitlyst Engineering Digest")
- **Description:** Refine `components/NewsletterForm.tsx` copy to position the newsletter as the monthly *Bitlyst Engineering Digest* (articles, experiments, notes), add a hidden honeypot field in `app/api/newsletter/route.ts`, and ensure accessible form labeling (`aria-label`, `aria-live` status announcements).
- **User Value:** Higher-intent subscribers and better protection against bot signups without adding third-party CAPTCHA friction.
- **Technical Approach:** Update `components/NewsletterForm.tsx` and `app/api/newsletter/route.ts` (keep existing Resend integration; no new paid services).
- **Dependencies:** P0.1.
- **Estimated Effort:** 1.5 hours.
- **Acceptance Criteria:**
  - Honeypot silently drops bot submissions; screen readers announce success/error states.

### P2.3 — Topic Clusters & Internal Linking Audit
- **Description:** Strengthen internal linking between pillar topics (e.g., Event Loop ↔ Promises ↔ Microtasks ↔ Web Workers) and ensure all `docs/` articles have descriptive `coverAlt` and accurate `modifiedTime`.
- **User Value:** Improves organic search rankings and pages-per-session.
- **Technical Approach:** Enhance `RelatedPosts` scoring if needed; audit top 15–20 pillar posts for internal cross-links.
- **Dependencies:** P2.1.
- **Estimated Effort:** 2–3 hours.
- **Acceptance Criteria:**
  - Core topic clusters link bidirectionally; sitemap and canonical URLs verified.

---

## P3: Future Experiments & Interactive Developer Tools

### P3.1 — Standalone Interactive Tools (`/tools/[slug]`)
- **Description:** Build lightweight, standalone educational tools tied directly to Bitlyst articles — starting with **JavaScript Event Loop Visualizer** or **HTTP Cache Simulator**.
- **User Value:** High shareability, backlinks, and memorable hands-on learning.
- **Technical Approach:** Individual client components under `app/tools/[slug]/page.tsx` with zero heavy dependencies and no generic playground framework. Each tool links back to its companion Bitlyst article(s).
- **Dependencies:** P1 complete and content rhythm established.
- **Estimated Effort:** 6–10 hours per tool.
- **Acceptance Criteria:**
  - Works on mobile and desktop, keyboard-accessible, fast initial load, and linked from related articles.

---

## Recommended Execution Order

1. **Review & approve** `BITLYST_PRODUCT_AUDIT.md` and `BITLYST_IMPLEMENTATION_PLAN.md`.
2. **Execute P0** (P0.1 → P0.2 → P0.3 → P0.4) in small, independently verified commits.
3. **Execute P1** (P1.1 Engineering Lab → P1.2 Engineering Notes → P1.3 Homepage & Nav → P1.4 Series).
4. **Execute P2** (Start Here, Newsletter polish, Topic clusters) once Lab & Notes have initial content.
5. **Defer P3** (Interactive Tools) until the publication structure and publishing cadence are running smoothly.
