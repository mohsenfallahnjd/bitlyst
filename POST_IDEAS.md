# Post ideas

Backlog of post ideas. When you start one, move it to **Writing**. When it's published, move it to **Published** with its slug.

Each idea: working title, **series** (slug from `lib/series.ts`, or —), the mental model (one line), and why it's worth writing.

## Backlog

### Experiments worth running

Start with a prediction readers can make. Publish the smallest reproduction, the evidence that settled the question, and one change that could make the prediction come out differently.

- [x] **Can you tell which tab wrote the last sentence?** — `engineering`
  - Model: two editors can each have a perfectly good save history and still lose a sentence between them.
  - Experiment: open one draft in two tabs, edit different paragraphs, then deliver the saves in reverse order. Replay the same edits with a revision check and show both the saved text and the losing tab.
  - Why: readers get a repeatable test for what their own “Saved” badge promises.
- [ ] **The page that survived a deploy** — `nextjs-field-notes`
  - Model: Back can bring an old page back to life, complete with its old JavaScript.
  - Experiment: stamp a build ID into the page and the API response. Navigate away, deploy a second build, then go Back and fetch fresh data. Record `pageshow.persisted` and both IDs. Compare with a reload.
  - Why: a two-build demo shows how to distinguish a restored page from a stale server response.
- [ ] **Can you make a slow search feel faster by delaying it?** — —
  - Model: each result list asks your eyes to find the right row again.
  - Experiment: replay the same keystrokes and response timings with instant updates and a short debounce. Give readers a target to click. Compare time to first result, time to correct click, and misses.
  - Why: readers can test whether the metric on the dashboard matches the task they came to do.
- [ ] **Why did scrollY change while the words stood still?** — —
  - Model: the browser can adjust the scroll position to keep a paragraph in place as content above it grows.
  - Experiment: insert a banner above a half-read article. Film the same marked sentence with scroll anchoring enabled and disabled in a supporting browser. Log its screen position alongside `scrollY`.
  - Why: readers can see how a changing scroll offset can mean the words stayed still.

### More ideas

- [ ] **Deoptimization: why V8 throws away your fast code** — `under-the-benchmark`
  - Model: the optimizer made a bet about your types and lost.
  - Why: sequel to the hidden-classes and V8 tiers posts.
- [ ] **WeakMap and WeakRef: references that don't keep things alive** — `under-the-benchmark`
  - Model: a sticky note on an object instead of a rope tied to it.
  - Why: short follow-up to the GC posts, and the fix for the cache leak in the memory-leaks post.
- [ ] **What happens when you type a URL and press Enter** — `engineering`
  - Model: a relay race: DNS → TCP/TLS → HTTP → parse → render.
  - Why: the most asked frontend interview question.
- [ ] **Why `z-index: 9999` does nothing: stacking contexts** — —
  - Model: z-index only competes inside its own folder; a child can never climb above its parent's folder.
  - Why: everyone hits it, few can explain it. First CSS post on the blog.
- [ ] **`==` vs `===`: the coercion rules in one table** — `js-plot-twists`
  - Model: `==` converts first, then compares; `===` refuses to convert.
  - Why: joins the plot-twists posts next to `javascript-map-parseint` and the sort post.
- [ ] **Why a global regex matches every other time** — `js-plot-twists`
  - Model: a global regex keeps a bookmark in `lastIndex` between calls to `test()`.
  - Why: the same input can pass validation once and fail on the next click.

### Common mistakes (`common-mistakes`)

- [ ] **`new Date("2026-11-16")` is yesterday in some time zones** — `js-plot-twists`
  - Model: a date-only string is read as UTC midnight, then shown in local time.
  - Why: real production bug everyone meets once.
- [ ] **`NEXT_PUBLIC_` means public: leaking secrets into the bundle**
  - Model: anything the browser can read, everyone can read; the prefix is a copy-to-client switch.
  - Why: common and costly mistake; joins the security set.
- [ ] **A `<div onClick>` is not a button**
  - Model: a button comes with keyboard, focus and screen-reader support for free; a div comes with none.
  - Why: first accessibility post; very common review comment.
- [ ] **Your benchmark is lying: microbenchmark mistakes** — `under-the-benchmark`
  - Model: you measured the warm-up, or code the optimizer deleted.
  - Why: explains the method behind *Under the Benchmark*; builds on `v8-compiler-tiers`.

### Engineering (`engineering`)

- [ ] **Feature flags: deploy is not release**
  - Model: the code ships dark; a switch turns it on.
  - Why: core idea behind trunk-based development and safe rollouts.
- [ ] **The N+1 query problem**
  - Model: one trip to the shop per item instead of one trip with a list.
  - Why: the most common backend performance bug; frontend devs hit it in server components too.
- [ ] **Rate limiting: the token bucket**
  - Model: a bucket refills at a fixed rate; each request spends a token, an empty bucket means 429.
  - Why: pairs with `debounce-vs-throttle` (client side vs server side).
- [ ] **Logs, metrics, traces: the three questions of observability**
  - Model: what happened, how often, and where the time went.
  - Why: senior-interview topic with a simple frame.
- [ ] **Technical debt is a loan, not a mess** (article)
  - Model: borrowing speed now and paying interest on every change later.
  - Why: gives words for arguing about refactoring time; soft-skill article.
- [ ] **The wrong abstraction costs more than duplication** (article)
  - Model: DRY is about knowledge, not about lines that look alike.
  - Why: opinion piece; pairs with `solid-principles` and the APOSD brief.
- [ ] **How to review a pull request** (article)
  - Model: review the design first, the details last.
  - Why: pairs with `feedback-with-evidence-not-drama`.

### Behind the Scenes (`behind-the-scenes`)

- [ ] **How Turbopack chunks your code** — `behind-the-scenes`
  - Model: splitting a bundle into shared boxes so one edit doesn't force the browser to re-download the whole app.
  - Why: inspired by `nextjs.org/blog/turbopack-chunking`.

### Book Bites (`book-bites`)

- [ ] **The Pragmatic Programmer** (Hunt & Thomas): broad habits, many short ideas; pick the 5 that still hold up.
- [ ] **Refactoring** (Martin Fowler): small safe steps; code smells as a vocabulary.
- [ ] **Designing Data-Intensive Applications** (Martin Kleppmann): big book; brief it as "what every frontend dev should know about the backend".
- [ ] **Clean Code** (Robert C. Martin): pairs with the APOSD brief and their public debate; brief it fairly, with its weak spots.
- [ ] **Don't Make Me Think** (Steve Krug): usability in a few rules; short book, very usable on Monday for frontend devs.
- [ ] **The Staff Engineer's Path** (Tanya Reilly): what "senior" means beyond code; pairs with the soft-skill articles.
