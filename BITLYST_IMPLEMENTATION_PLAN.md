# Bitlyst — Prioritized Implementation Plan

This plan translates the **Bitlyst Product Evolution Strategy** and `BITLYST_PRODUCT_AUDIT.md` into small, independent, verifiable increments that respect Next.js 16 Cache Components, preserve all existing URLs, and stay sustainable within 4–6 hours/week.

**Last verified:** 12 December 2026 against the live repository (not the 11 December audit alone).  
**Active phase:** Phase 3 — Growth, Distribution & Audience Development.

---

## Verified current state

Bitlyst is an independent engineering publication (**Engineering beyond the surface.**) with ~100 evergreen articles, 3 Engineering Notes, 1 news brief, 7 series (including **Behind the Scenes**), and full Lab/Notes routes. Platform work from P0–P1 is in place. Audience development is not: there is no distribution playbook, social posting still has no templates or UTM convention, leftover “bite-sized” copy still appears on share cards and index pages, and the newsletter is still a generic subscribe form.

| Area | What exists | Status |
| :--- | :--- | :--- |
| **Positioning** | Tagline, About (publication vs author), RSS, homepage hero | **Shipped** — leftovers on `/posts`, `llms.txt`, OG fallback, `app/manifest.ts`, `app/opengraph-image.tsx` |
| **Articles** | `/p/[slug]`, covers, OG, `repoUrl` / `demoUrl` / `references`, related content | **Shipped** |
| **Lab** | `/lab`, `/lab/[slug]`, loaders, sitemap/RSS/`llms.txt`, empty-state `noindex` | **Shipped, empty** — `docs/lab/` has no experiments |
| **Notes** | `/notes`, 3 published notes | **Shipped** |
| **Series** | `difficulty`, `relatedSeries`, `prerequisites`, Behind the Scenes | **Shipped** |
| **Start Here** | About “Where to start” lists series; no `/start-here` | **Not shipped** (P2.1) |
| **Newsletter** | Resend contacts API, rate limit, form on home/about/posts | **Subscribe only** — not positioned as Engineering Digest; no honeypot; no send pipeline in-repo |
| **Syndication** | `scripts/{devto,dailydev,medium,hackernoon}.ts`; GitHub Action syncs every changed `docs/*.mdx` to **dev.to as drafts** | **Scripts exist; no selection policy** |
| **Analytics** | Vercel Analytics, Speed Insights, GTM container, `/admin` (Redis views, reactions, comments, 30-day chart, top posts/tags) | **Enough to operate** — no channel/UTM reporting, no newsletter conversion event |
| **Social** | Personal LinkedIn + X on About/author bio; X + GitHub in footer; Web Share / copy button; 1200×630 covers + generated OG | **Identity exists; distribution process does not** |

Working tree (uncommitted, not part of this plan): Behind the Scenes #1 (`nextjs-go-routes-behind-the-scenes`) and a header simplification to Articles / Series / About.

---

## P0: Essential Foundation — **Complete**

Residual: a few surfaces still say “bite-sized tips”. Folded into **P3.2**.

### P0.1 — Editorial Positioning & Site Metadata Refresh — **Complete**
- **Description:** Update global title, description, tagline ("Engineering beyond the surface."), Open Graph/Twitter metadata, RSS channel metadata, and footer copy to reflect Bitlyst's independent engineering publication identity.
- **User Value:** First-time visitors and search engines immediately recognize Bitlyst as a deep, evidence-driven engineering publication rather than a generic tips blog.
- **Technical Approach:** Update `app/layout.tsx`, `components/Footer.tsx`, `app/rss.xml/route.ts`, and `app/page.tsx` hero copy.
- **Dependencies:** None.
- **Estimated Effort:** 1–2 hours.
- **Acceptance Criteria:**
  - Global metadata, RSS feed, and homepage hero reflect the new tagline and editorial description.
  - `bun run typegen` and `bun run check` pass.

### P0.2 — About Page & Author Positioning — **Complete**
- **Description:** Refactor `app/about/page.tsx` to clearly separate **Bitlyst (the publication)** — mission, editorial philosophy, four pillars — from **Mohsen Fallahnejad (the author)** — engineering focus, links to GitHub/LinkedIn/X/Website, and featured-in outlets. Replace the naive "Start with these" (latest 3 posts) with a link to curated entry points.
- **User Value:** Builds technical credibility and gives engineers a clear reason to trust and follow the publication.
- **Technical Approach:** Edit `app/about/page.tsx` using existing design tokens and `ProfilePage` JSON-LD; do not invent credentials or experience.
- **Dependencies:** P0.1.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Distinct sections for "About Bitlyst", "Editorial Philosophy", and "About the Author".
  - Responsive on mobile/tablet/desktop; passes typecheck and lint.

### P0.3 — Article Experience Enhancements (Repo, Demo & References) — **Complete**
- **Description:** Extend `DocMeta` in `lib/mdSource.ts` with optional `repoUrl`, `demoUrl`, and `references` (`{ label: string; url: string }[]`). Render subtle, high-signal action links in the article header and a clean "References" section at the bottom of `app/p/[...slug]/page.tsx`.
- **User Value:** Makes technical investigations and reproducible articles immediately actionable with direct links to source code, live demos, and specs.
- **Technical Approach:** Update `DocMeta` and `parseDoc` in `lib/mdSource.ts`; render conditionally in `app/p/[...slug]/page.tsx` only when frontmatter fields are present.
- **Dependencies:** None.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Existing ~99 articles render identically with zero regressions.
  - Articles with `repoUrl`, `demoUrl`, or `references` display them cleanly with `rel="noopener noreferrer"` and accessible labels.

### P0.4 — Baseline Test Suite for Content & SEO — **Complete**
- **Description:** Add a lightweight test suite (using `bun test`) covering `lib/mdSource.ts`, `lib/series.ts`, `lib/tags.ts`, and sitemap/slug invariants.
- **User Value:** Prevents accidental broken slugs, frontmatter regressions, or SEO drops as new content collections are added.
- **Technical Approach:** Add `tests/` with `bun test` script in `package.json` (zero new dependencies).
- **Dependencies:** None.
- **Estimated Effort:** 1.5 hours.
- **Acceptance Criteria:**
  - `bun test` runs in <2s and verifies post loading, draft filtering, series ordering, and tag counts.

---

## P1: High-Value Publication Features — **Complete** (Lab has no published experiments yet)

Header does not list Lab/Notes (they live in the footer). That is acceptable while Lab is empty and the header must stay one row on mobile.

### P1.1 — Engineering Lab (`/lab` & `/lab/[slug]`) — **Complete as platform**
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
- **Residual:** No `docs/lab/*.mdx` yet; index is `noindex` until the first experiment ships. First Lab write-up is **editorial work**, not a Phase 3 platform milestone.

### P1.2 — Engineering Notes (`/notes` & `/notes/[slug]`) — **Complete**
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

### P1.3 — Homepage & Navigation Evolution — **Complete**
- **Description:** Evolve `app/page.tsx` and `components/NavLinks.tsx` to surface all publication pillars cleanly without crowding the page.
- **User Value:** New and returning visitors immediately see Bitlyst's depth: featured investigation, topics, Engineering Lab, latest articles, Engineering Notes, technical series, and newsletter.
- **Technical Approach:**
  - Keep the sticky header short; Lab, Notes, News, and Topics live in the footer (and on the homepage when they have content).
  - Homepage: Hero → Newest → Explore Topics → News strip → Lab highlights (hidden when empty) → Latest Articles → Recent Notes → Technical Series → Newsletter.
  - Keep homepage fully static (no server-side stats calls).
- **Dependencies:** P1.1, P1.2.
- **Estimated Effort:** 3 hours.
- **Acceptance Criteria:**
  - Clean editorial hierarchy on mobile and desktop; no dashboard clutter.
  - All existing routes remain accessible; header stays single-row on mobile.

### P1.4 — Technical Series & Learning Paths Enhancements — **Complete**
- **Description:** Enrich `lib/series.ts` and `app/series/[slug]/page.tsx` with `difficulty`, `prerequisites`, and `relatedSeries` fields.
- **User Value:** Helps readers choose the right learning path and understand what they need to know before starting.
- **Technical Approach:** Extend `Series` type in `lib/series.ts`; render metadata badges and a "Related series" section on `app/series/[slug]/page.tsx`. Existing `SeriesProgress` and `SeriesNav` are preserved.
- **Dependencies:** None.
- **Estimated Effort:** 2 hours.
- **Acceptance Criteria:**
  - Series landing pages display difficulty, prerequisites (when set), and related series links.

---

## P2: Audience, Discovery & Engagement — **Partially complete**

P2.3 relationship infrastructure shipped. **P2.1 Start Here** and **P2.2 newsletter positioning** did not ship; they are absorbed into Phase 3 (P3.6 and P3.4) because they now serve growth, not platform completeness.

### P2.1 — Curated "Start Here" Page (`/start-here`) — **Not shipped → P3.6**
- **Description:** Create a curated entry point organized by the four editorial pillars (JavaScript & Frontend Internals, Frontend Architecture, Engineering Practices, AI in Software Development) with hand-picked articles and series.
- **User Value:** Gives new readers a guided path through ~100+ posts instead of an overwhelming chronological archive.
- **Technical Approach:** Static data config in `lib/startHere.ts` referencing verified post/series slugs + `app/start-here/page.tsx` + add to `app/sitemap.ts` and link from About & Homepage.
- **Dependencies:** P1.3, P1.4.
- **Estimated Effort:** 2–3 hours.
- **Acceptance Criteria:**
  - `/start-here` renders curated recommendations per pillar with zero broken links (verified by test).
- **Current substitute:** About → “Where to start” lists series. Enough to browse; not a pillar-guided first visit.

### P2.2 — Newsletter Positioning & Spam Hardening ("Bitlyst Engineering Digest") — **Not shipped → P3.4**
- **Description:** Refine `components/NewsletterForm.tsx` copy to position the newsletter as the monthly *Bitlyst Engineering Digest* (articles, experiments, notes), add a hidden honeypot field in `app/api/newsletter/route.ts`, and ensure accessible form labeling (`aria-label`, `aria-live` status announcements).
- **User Value:** Higher-intent subscribers and better protection against bot signups without adding third-party CAPTCHA friction.
- **Technical Approach:** Update `components/NewsletterForm.tsx` and `app/api/newsletter/route.ts` (keep existing Resend integration; no new paid services).
- **Dependencies:** P0.1.
- **Estimated Effort:** 1.5 hours.
- **Acceptance Criteria:**
  - Honeypot silently drops bot submissions; screen readers announce success/error states.

### P2.3 — Topic Clusters & Internal Linking — **Complete as infrastructure**
- **Description:** Strengthen internal linking between pillar topics (e.g., Event Loop ↔ Promises ↔ Microtasks ↔ Web Workers) and ensure all `docs/` articles have descriptive `coverAlt` and accurate `modifiedTime`.
- **User Value:** Improves organic search rankings and pages-per-session.
- **Technical Approach:** `lib/relationships.ts` + `components/RelatedContent.tsx` (explicit frontmatter + bidirectional back-references); `RelatedPosts` remains tag-based article-to-article. Tests in `tests/content.test.ts` fail on unresolved relationship slugs.
- **Dependencies:** P2.1 (originally); shipped independently.
- **Estimated Effort:** 2–3 hours.
- **Acceptance Criteria:**
  - Core topic clusters link bidirectionally; sitemap and canonical URLs verified.
- **Residual:** Ongoing editorial work — add `relatedPosts` / `relatedLab` / `relatedNotes` as new pieces ship. Do not rebuild linking machinery.

---

## Phase 3: Growth, Distribution & Audience Development

**Objective:** Help Bitlyst reach more developers, make the editorial identity recognizable off-site, bring readers back, and grow the newsletter — without new products, paid stacks, or a second analytics app.

**Constraint:** ~4–6 hours/week. Promote existing work; do not increase publishing volume to “feed channels.”

**Prioritization used here:** (1) audience growth, (2) professional visibility, (3) returning readers, (4) newsletter, (5) effort and maintenance.

### Channel decisions (evidence, not defaults)

| Channel | Role | Why |
| :--- | :--- | :--- |
| **Personal LinkedIn** (`linkedin.com/in/mohsenfallahnjd`) | **Primary** | Professional engineering audience; already linked from About, author bio, JSON-LD. No company page. |
| **X** (`@themohsenme`) | Secondary | Fast distribution of the same insight; already `twitter:site` / `creator`. |
| **HackerNoon** | Selective syndication | Already proven: 3 articles featured, 1 podcast episode, 1 newsletter pickup. Manual review cost is high — submit only flagship pieces. |
| **daily.dev** | Selective **link** shares | Developer feed; scripts already match canonical URL. API posting needs paid Startups; `--dry` + manual share is enough. Do not republish full text. |
| **dev.to** | Selective, always canonical | Converter + `canonical_url` already exist. Current GitHub Action drafts **every** changed `docs/*.mdx` — too broad. Keep for  a few evergreen investigations, not Notes/News. |
| **Medium** | **Default skip** | No API for new integrations; paste workflow; weaker overlap with this audience; duplicate-content cost for little unique reach. |

Canonical URL is always `https://bitlyst.blog/p/{slug}` (or `/notes/`, `/lab/`). Syndicated copies must set canonical / “First Seen At” and a source line, except HackerNoon (editors reject promotional footers; “First Seen At” is the attribution).

**Do not syndicate:** Engineering Notes (too short / already native URLs), news briefs, drafts, anything with `devto: false` / `medium: false` / `hackernoon: false` / `dailydev: false`.

**Do syndicate (when time allows):** Behind the Scenes and Under the Benchmark flagships, posts already in `featuredIn`, standalone investigations with a measured result.

---

### P3.1 — Editorial Distribution Playbook — **Start here**

- **Description:** Write a short, reusable process for turning one published piece into LinkedIn + X posts (and, only if it meets the bar, one syndication target). Includes copy templates, visual rules, UTM convention, and a weekly timebox.
- **User value:** Consistent professional presence without inventing a new post every time. 100+ articles can start working as distribution inventory.
- **Technical approach:** Documentation only. Add `DISTRIBUTION.md` (linked from `WRITING_GUIDE.md` and `CLAUDE.md`). No app code, no social APIs, no schedulers.
- **Affected files:** `DISTRIBUTION.md` (new), `WRITING_GUIDE.md`, `CLAUDE.md`.
- **Dependencies:** None.
- **Estimated effort:** 2–3 hours.
- **Weekly workflow (quality over frequency):**

  1. **Select** (15 min) — one Article or Note. Prefer: newest flagship, a series part with a sharp mental model, or an evergreen post `/admin` shows is quiet but still relevant.
  2. **Extract the insight** (15 min) — one sentence the reader can repeat (usually the mental model or the measured result).
  3. **Write copy** (30–45 min) — LinkedIn long post + X short post from the templates below. Same insight, different length. No emoji in headings; at most one in the body.
  4. **Visual** (5 min) — attach the post `cover` (already 1200×630, shared blue template). Notes without a cover use `https://bitlyst.blog/og?kind=note&slug=…`.
  5. **Publish** (15 min) — LinkedIn first, then X, then (optional) one syndication channel if the piece matches the table above.
  6. **Track** (10 min) — note date, URL, UTM, and a one-line result next week (impressions / site referral if visible).
  7. **Adjust** — promote formats that actually send readers (`behind-the-scenes`, benchmarks, Notes) more than those that do not.

  Timebox: **~2 hours/week** for distribution. Remaining 2–4 hours stay on writing.

- **Templates (to live in `DISTRIBUTION.md`):**
  - **LinkedIn:** hook (surprising result or bug) → 3–6 short lines of mechanism → one takeaway → link with UTMs → no “like and share.”
  - **X:** 1–2 posts: the insight + link; optional reply with the interview-quote line.
  - **UTM:** `utm_source=linkedin|x|dailydev|devto|hackernoon`, `utm_medium=social|syndication`, `utm_campaign={slug}`.
- **Acceptance criteria:**
  - `DISTRIBUTION.md` exists and can be followed for a real post without further invention.
  - Templates, channel rules, UTM scheme, and the 2-hour weekly cap are explicit.
  - Selection criteria and “do not syndicate” list are written down.
  - One dry run against an existing post (e.g. Behind the Scenes #1 or a HackerNoon-featured article) is documented as an example — copy stays in the playbook, not published by this milestone.

---

### P3.2 — Social identity, Open Graph, and leftover copy

- **Description:** Make every share card and index page say the same thing as the homepage: **Engineering beyond the surface.** Reuse the existing cover + OG pipeline; do not add an image generator or social CMS.
- **User value:** Off-site unfurls and Google snippets match the publication readers actually land on. LinkedIn/X previews stop looking like a tips blog.
- **Technical approach:** Copy/metadata only. Default share image remains `app/opengraph-image.tsx` + `lib/og.tsx`. Article/Note share images remain the cover when present, else `/og`. Add Lab to `/og?kind=lab`. Put LinkedIn next to X in the footer social group.
- **Affected files:** `app/opengraph-image.tsx`, `app/og/route.tsx`, `app/manifest.ts`, `app/posts/page.tsx`, `app/tags/[tag]/page.tsx`, `lib/llmsTxt.ts`, `components/Footer.tsx`, optionally unused `app/about/_sections/*` (dead copy still saying “bite-sized”).
- **Dependencies:** None (can run beside P3.1).
- **Estimated effort:** 2–3 hours.
- **Acceptance criteria:**
  - No remaining public “Bite-sized JavaScript, React, and Next.js tips” (or equivalent) in metadata, OG fallback, manifest, `/posts`, tag pages, or `llms.txt`.
  - Default OG image title/alt use the current tagline.
  - `/og?kind=lab&slug=` renders a labeled Lab card (even if no experiment is published yet).
  - Footer “Feeds & Social” includes LinkedIn (personal profile), X, GitHub, RSS.
  - Homepage, articles, Notes, and RSS already using the new positioning stay unchanged aside from the leftover surfaces above.

---

### P3.3 — Syndication policy and stop-the-spray workflow

- **Description:** Keep the four scripts; stop treating them as “publish everything.” Make cross-posting opt-in per slug, record live URLs in frontmatter, and change CI so a docs edit does not silently draft every article on dev.to.
- **User value:** Protects canonical SEO, saves hours, and concentrates effort on channels that have already featured Bitlyst (HackerNoon) or match the audience (daily.dev link posts, occasional dev.to).
- **Technical approach:**
  - Document selection rules in `DISTRIBUTION.md` (from P3.1).
  - Change `.github/workflows/devto.yml` from “all changed `docs/*.mdx`” to **workflow_dispatch only** (explicit slugs), or require a frontmatter flag such as `syndicate: [devto]` before the Action runs. Default remains draft (`DEVTO_PUBLISH=false`).
  - After a successful cross-post, record `devto` / `dailydev` / `hackernoon` / `medium` URL in frontmatter (scripts already print this).
  - Do not add Medium/HackerNoon APIs. Do not buy daily.dev Startups unless manual sharing is clearly the bottleneck.
- **Affected files:** `.github/workflows/devto.yml`, `DISTRIBUTION.md`, optionally a short comment at the top of each `scripts/*.ts`.
- **Dependencies:** P3.1 (criteria). Scripts themselves stay.
- **Estimated effort:** 2 hours.
- **Acceptance criteria:**
  - Pushing an ordinary new `docs/*.mdx` file does **not** create a new dev.to draft unless explicitly requested.
  - `bun scripts/devto.ts --plan <slug>` / `dailydev.ts --plan` / `medium.ts --status` / `hackernoon.ts --status` remain the operator interface.
  - Policy states: Medium skip-by-default; HackerNoon and dev.to selective; daily.dev link-only; Notes/news never auto-syndicated.
  - Canonical URL handling in the scripts is unchanged (already correct).

---

### P3.4 — Bitlyst Engineering Digest (newsletter growth)

- **Description:** Reposition the existing Resend signup as a **monthly** digest, harden the form, and fire one analytics event on success. Sending stays in the Resend dashboard — no new provider, no in-app composer, no per-post blast unless a digest is empty that month.
- **User value:** Subscribers know what they are joining; signup quality and measurement improve; returning readers get a reason to come back without living on social feeds.
- **Technical approach:**
  - Copy in `components/NewsletterForm.tsx`: name the list **Bitlyst Engineering Digest**; monthly cadence; mix of articles, Notes, and (when they exist) Lab; unsubscribe already implied.
  - Hidden honeypot field; reject in `app/api/newsletter/route.ts` if filled. Keep the 5 req/hr rate limit.
  - Accessible name on the email input; `aria-live` on success/error (success state already swaps the form).
  - On HTTP 200, send a GTM/dataLayer event (`newsletter_subscribe`) via the existing `@next/third-parties/google` container — no extra vendor.
  - Digest content rule (in `DISTRIBUTION.md`): 3–5 links max, one featured insight, one “start here” series link. Write it in Resend; do not build templates in the Next app.
- **Affected files:** `components/NewsletterForm.tsx`, `app/api/newsletter/route.ts`, `DISTRIBUTION.md`.
- **Dependencies:** P3.1 for schedule/content rules; P3.2 not required.
- **Estimated effort:** 2–3 hours.
- **Acceptance criteria:**
  - Visible copy uses “Bitlyst Engineering Digest” and “monthly.”
  - Honeypot submissions return 200 without creating a Resend contact (do not teach bots the difference).
  - Screen readers announce success and error.
  - A `newsletter_subscribe` event is defined and documented for GTM (verify in preview, not by building a dashboard).
  - `RESEND_API_KEY` / `RESEND_AUDIENCE_ID` remain the only email configuration.

---

### P3.5 — Measurement using tools that already exist

- **Description:** Write a one-page measurement map so distribution decisions use Vercel Analytics, GTM/GA (if the container forwards to GA4), `/admin`, and Resend — instead of a new dashboard. Add UTMs from P3.1; confirm what each tool already answers.
- **User value:** Know which channel and which format send readers, without extra infrastructure or Redis schema changes.
- **What is already available (do not duplicate):**
  - **Vercel Analytics** — page views, routes, Web Vitals companion via Speed Insights.
  - **Speed Insights** — Core Web Vitals (keep as-is; not a growth KPI).
  - **GTM** — loaded in `app/layout.tsx` from `NEXT_PUBLIC_GTM_ID`. No custom events in app code today; P3.4 adds one.
  - **`/admin`** (`lib/adminReport.ts`) — all-time / 7-day / 30-day views, WoW change, views per post, reactions, comments, top tags. No referrers, no UTMs, no newsletter.
  - **Resend dashboard** — audience size, unsubscribes, (once sending) open/click.
  - **Client `VisitTracker`** — local streak / last visit; not a site-wide returning-reader metric.
- **Useful measurements and where to read them:**

  | Question | Source |
  | :--- | :--- |
  | Organic vs referral | GTM → GA4 (or Vercel Analytics referrers if enabled) |
  | Traffic by distribution channel | UTM landings in GA4 (`utm_source`) |
  | Article-level engagement | `/admin` views, reactions, comments |
  | Format mix (article vs Note vs Lab vs series) | Compare `/admin` slugs + Vercel route breakdown |
  | Newsletter signup conversion | GTM `newsletter_subscribe` / unique `/` and `/p/*` visitors |
  | Newsletter retention | Resend unsub + click rates after the first two digests |
  | Returning readers | GA4 returning users — **not** Redis, **not** a new table |

- **Technical approach:** Add a “How we measure” section to `DISTRIBUTION.md`. Optional: append UTM query params only on **outbound** share URLs if a dedicated LinkedIn/X share href is added later; do not change Redis view counting. Do not extend `/admin`.
- **Affected files:** `DISTRIBUTION.md`; GTM console (outside the repo). No new dependencies.
- **Dependencies:** P3.1 (UTM names), P3.4 (signup event).
- **Estimated effort:** 1.5–2 hours.
- **Acceptance criteria:**
  - The playbook lists each growth question and a single source of truth.
  - No new analytics UI, vendor, or `getPostStats()` usage on pages.
  - After two weeks of P3.1 posting, a written note (even a few lines in the playbook) records which channel sent traffic — using existing tools.

---

### P3.6 — Curated Start Here (residual P2.1)

- **Description:** A static `/start-here` organized by the four About pillars, hand-picked posts and series, linked from About and the homepage. Converts social and digest traffic into a second pageview and a returning habit.
- **User value:** New readers arriving from LinkedIn/X are not dumped into a 100-post archive.
- **Technical approach:** `lib/startHere.ts` (verified slugs) + `app/start-here/page.tsx` + sitemap + tests that every slug resolves. Do not auto-pick by recency.
- **Affected files:** `lib/startHere.ts`, `app/start-here/page.tsx`, `app/sitemap.ts`, `app/about/page.tsx`, `app/page.tsx`, `tests/content.test.ts`, `components/Footer.tsx`.
- **Dependencies:** None technically; **schedule after P3.1–P3.4** so there is traffic worth converting.
- **Estimated effort:** 2–3 hours.
- **Acceptance criteria:**
  - `/start-here` renders four pillars with working links (test-enforced).
  - Linked from About (replace or sit above the series grid) and once from the homepage.
  - Existing `/p/*`, `/series/*`, `/notes/*` URLs unchanged.

---

## Phase 3 dependencies and order

```
P3.1 Playbook ─────────────────────────────────┐
     │                                         │
     ├─► P3.3 Syndication policy               │
     │                                         ▼
P3.2 OG / copy leftovers                  P3.4 Digest form ─► P3.5 Measurement
                                               │
                                               ▼
                                          P3.6 Start Here (last)
```

P3.1 and P3.2 can proceed in parallel. P3.6 is last on purpose: a start page without distribution is another quiet route.

**Estimated total (Phase 3):** **12–16 hours** (~3 weeks at 4–6 hours/week, if writing time is protected). P3.1–P3.5 without Start Here: **10–13 hours**.

---

## Phase 3 out of scope

- LinkedIn **company** page, community Discord/Slack, comments-as-social-network, or reader accounts.
- New email provider or in-app newsletter composer (Resend dashboard is enough).
- New analytics dashboard, warehouse, or referrer tracking in Redis.
- Auto-posting bots to LinkedIn or X; Buffer/Hootsuite unless the 2-hour manual cap clearly fails later.
- Syndicating every article; full-text daily.dev posts; Medium as a default channel.
- Buying daily.dev Startups solely to automate Squad posts.
- Moving existing `/p/*` URLs; renaming series; building a CMS.
- Interactive developer tools (Event Loop Visualizer, HTTP Cache Simulator) — **Future phase**, below.
- Shipping the first Lab experiment as a *platform* task (write it when the editorial calendar wants a benchmark, not to “fill `/lab`”).

---

## Future phase: Interactive Developer Tools

*(Original P3 — deferred until the publishing and distribution workflow from Phase 3 is established.)*

Do not start this while P3.1 is still unproven. High shareability is real, but only after LinkedIn/X posting is a habit; otherwise the tools will not be distributed.

### F.1 — Standalone Interactive Tools (`/tools/[slug]`)

- **Description:** Build lightweight, standalone educational tools tied directly to Bitlyst articles — starting with **JavaScript Event Loop Visualizer** or **HTTP Cache Simulator**.
- **User value:** High shareability, backlinks, and memorable hands-on learning.
- **Technical approach:** Individual client components under `app/tools/[slug]/page.tsx` with zero heavy dependencies and no generic playground framework. Each tool links back to its companion Bitlyst article(s).
- **Dependencies:** Phase 3 distribution workflow in regular use (P3.1 done and used for at least a few weeks). Companion articles already exist (`javascript-event-loop`, `cdn-explained-nextjs` / Next.js caching posts).
- **Estimated effort:** 6–10 hours per tool.
- **Acceptance criteria:**
  - Works on mobile and desktop, keyboard-accessible, fast initial load, and linked from related articles.
  - Own URL under `/tools/[slug]`; does not alter existing article URLs.
  - Promoted through the Phase 3 playbook (LinkedIn + X + optional daily.dev link), not by building more surface area.

---

## Recommended execution order

1. **P3.1 Editorial Distribution Playbook** — first Phase 3 milestone. Unlocks audience growth this week with no new infrastructure.
2. **P3.2** share-card / leftover copy (parallel with 3.1 if time).
3. **P3.3** syndication opt-in (before the next bulk docs push).
4. **P3.4** Engineering Digest form + GTM event.
5. **P3.5** measurement map after the first two weeks of posting.
6. **P3.6** Start Here once social/digest traffic exists.
7. **Defer F.1 Interactive Tools** until the distribution habit is real.
