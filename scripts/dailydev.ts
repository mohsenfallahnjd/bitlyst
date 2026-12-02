/**
 * Share Bitlyst posts on daily.dev (Squad link posts).
 *
 *   bun scripts/dailydev.ts <slug...>           share links to your Squad
 *   bun scripts/dailydev.ts <slug...> --dry     print payloads only
 *   bun scripts/dailydev.ts <slug...> --plan    list what would be posted
 *   bun scripts/dailydev.ts --squads            list Squads you can post to
 *
 * Needs DAILYDEV_API_KEY (daily.dev → Settings → API Access) and DAILYDEV_SQUAD_ID
 * (Squad handle or id; run --squads to list yours).
 *
 * Posting through the API requires daily.dev for Startups on that Squad (paid).
 * Without it, use --dry and share the link + commentary in the app. --squads and
 * Squad PATCH (description, images) still work on a free account when you are admin.
 *
 * Matches existing shares by canonical post URL (90-day history). Frontmatter
 * `dailydev: false` skips a post; `dailydev: "<daily.dev url>"` pins it as already shared.
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import matter from "gray-matter";
import { type DocMeta, loadMarkdownBySlug, loadMarkdownDocs } from "@/lib/mdSource";
import { absolute, toDevtoMarkdown } from "./devto";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

const SITE = "https://bitlyst.blog";
const API = "https://api.daily.dev/public/v1";

type DailyPost = {
  post: { id: string; title: string | null; url: string | null; type: string; commentsPermalink?: string };
};

type SquadRow = {
  role: string;
  seat: boolean;
  squad: { id: string; name: string; handle: string; permalink: string; features?: { apiPosting?: boolean | null } };
};

const normUrl = (u?: string | null) =>
  (u ?? "")
    .replace(/^https?:\/\/(www\.)?/, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");

const commentaryFor = (post: DocMeta) => {
  const custom = post as DocMeta & { dailydevCommentary?: string };
  const raw = (custom.dailydevCommentary as string | undefined) ?? post.summary ?? post.title;
  const trimmed = raw.trim();
  if (trimmed.length <= 250) {
    return trimmed;
  }
  const cut = trimmed.slice(0, 247).trimEnd();
  return `${cut}…`;
};

function buildShare(post: DocMeta) {
  return {
    url: `${SITE}/p/${post.slug}`,
    commentary: commentaryFor(post),
  };
}

function buildWritten(post: DocMeta) {
  const body = `${toDevtoMarkdown(post.content)}\n\n---\n\n*Originally published on [Bitlyst](${SITE}/p/${post.slug}).*`;
  if (body.length > 20_000) {
    throw new Error(`body is ${body.length} chars; daily.dev allows 20000`);
  }
  return {
    title: post.title,
    content: body,
    imageUrl: post.cover ? absolute(post.cover) : undefined,
  };
}

async function api<T>(method: string, route: string, body?: unknown): Promise<T> {
  const key = process.env.DAILYDEV_API_KEY;
  if (!key) {
    throw new Error("DAILYDEV_API_KEY is not set (daily.dev → Settings → API Access)");
  }
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}${route}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 15_000));
      continue;
    }
    if (!res.ok) {
      const text = await res.text();
      if (res.status === 403 && text.includes("Startups")) {
        throw new Error(
          "daily.dev for Startups is required to post via API on this Squad — share manually in the app, or use --dry. https://daily.dev/startups"
        );
      }
      throw new Error(`${method} ${route} → ${res.status}: ${text}`);
    }
    return (await res.json()) as T;
  }
}

async function myRecentPosts(): Promise<DailyPost[]> {
  const all: DailyPost[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const qs = new URLSearchParams({ period: "90d", limit: "50", sort: "createdAt", order: "desc" });
    if (cursor) {
      qs.set("cursor", cursor);
    }
    const res = await api<{ data: DailyPost[]; pagination?: { endCursor?: string | null } }>(
      "GET",
      `/profile/analytics/posts?${qs}`
    );
    all.push(...res.data);
    cursor = res.pagination?.endCursor ?? undefined;
    if (!cursor || !res.data.length) {
      return all;
    }
  }
  return all;
}

function findByCanonical(existing: DailyPost[], canonical: string) {
  const want = normUrl(canonical);
  return existing.find((row) => row.post.url && normUrl(row.post.url) === want);
}

async function listSquads() {
  const rows: SquadRow[] = [];
  let cursor: string | undefined;
  for (;;) {
    const qs = new URLSearchParams({ limit: "50" });
    if (cursor) {
      qs.set("cursor", cursor);
    }
    const res = await api<{ data: SquadRow[]; pagination?: { endCursor?: string | null } }>("GET", `/squads/?${qs}`);
    rows.push(...res.data);
    cursor = res.pagination?.endCursor ?? undefined;
    if (!cursor || !res.data.length) {
      break;
    }
  }
  if (!rows.length) {
    console.log("No squads returned. You may need a Squad seat with API posting enabled.");
    return;
  }
  console.log("Squads you belong to (use handle or id as DAILYDEV_SQUAD_ID):\n");
  for (const row of rows) {
    const post = row.squad.features?.apiPosting ? "api post ok" : "api post unclear";
    console.log(`  @${row.squad.handle}  ${row.squad.name}`);
    console.log(`    id: ${row.squad.id}  role: ${row.role}  ${post}`);
    console.log(`    ${row.squad.permalink}\n`);
  }
}

async function resolveSquadId(raw: string): Promise<string> {
  const trimmed = raw.replace(/^@/, "");
  if (/^[0-9a-f-]{36}$/i.test(trimmed) || trimmed.length > 20) {
    return trimmed;
  }
  let cursor: string | undefined;
  for (;;) {
    const qs = new URLSearchParams({ limit: "50" });
    if (cursor) {
      qs.set("cursor", cursor);
    }
    const res = await api<{ data: SquadRow[]; pagination?: { endCursor?: string | null } }>("GET", `/squads/?${qs}`);
    const hit = res.data.find((r) => r.squad.handle === trimmed || r.squad.id === trimmed);
    if (hit) {
      return hit.squad.id;
    }
    cursor = res.pagination?.endCursor ?? undefined;
    if (!cursor || !res.data.length) {
      break;
    }
  }
  throw new Error(`Squad "${raw}" not found in your squads list (run --squads)`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--squads")) {
    await listSquads();
    return;
  }

  const dry = args.includes("--dry");
  const plan = args.includes("--plan");
  const full = args.includes("--full");
  const squadArg = args.find((a) => a.startsWith("--squad="))?.slice("--squad=".length);
  const squadEnv = process.env.DAILYDEV_SQUAD_ID;
  const squadRaw = squadArg ?? squadEnv;
  if (!dry && !plan && !squadRaw) {
    console.error("Set DAILYDEV_SQUAD_ID in .env.local or pass --squad=<handle|id> (run --squads to list)");
    process.exit(1);
  }

  const slugs = args.includes("--all")
    ? loadMarkdownDocs().map((p) => p.slug)
    : args.filter((a) => !a.startsWith("--")).map((a) => path.basename(a).replace(/\.mdx?$/, ""));

  if (!slugs.length) {
    console.error(
      "Usage: bun scripts/dailydev.ts <slug|docs/file.mdx...>|--all [--squad=handle] [--dry] [--plan] [--full] | --squads"
    );
    process.exit(1);
  }

  const squadId = dry || plan || !squadRaw ? squadRaw ?? "dry" : await resolveSquadId(squadRaw);
  const existing = dry || plan ? [] : await myRecentPosts();
  let failed = 0;

  for (const slug of slugs) {
    const post = loadMarkdownBySlug(slug);
    if (!post) {
      console.log(`skip  ${slug} (missing or draft)`);
      continue;
    }
    const file = ["mdx", "md"].map((e) => path.join("docs", `${slug}.${e}`)).find((f) => fs.existsSync(f));
    const dailyField = file ? matter(fs.readFileSync(file, "utf8")).data.dailydev : undefined;
    if (dailyField === false) {
      console.log(`skip  ${slug} (dailydev: false)`);
      continue;
    }

    const payload = full ? buildWritten(post) : buildShare(post);
    const canonical = `${SITE}/p/${post.slug}`;

    if (dry) {
      console.log(`dry   ${slug}\n${JSON.stringify(payload, null, 2)}\n`);
      continue;
    }

    try {
      const pinned = typeof dailyField === "string" ? dailyField : undefined;
      const found = pinned ? { post: { commentsPermalink: pinned } } : findByCanonical(existing, canonical);
      if (plan) {
        console.log(
          found
            ? `skip  ${slug} (already shared → ${found.post.commentsPermalink ?? pinned})`
            : `post  ${slug} → Squad ${squadId} (${full ? "written" : "link"})`
        );
        continue;
      }
      if (found) {
        console.log(`skip  ${slug} → ${found.post.commentsPermalink ?? pinned} (already shared)`);
        continue;
      }

      const res = await api<{ data: { id: string; status: string; url: string | null } }>(
        "POST",
        `/squads/${squadId}/posts`,
        payload
      );
      const link = res.data.url ?? `(pending approval, id ${res.data.id})`;
      console.log(`share ${slug} → ${link} [${res.data.status}]`);
      console.log(`      add to frontmatter: dailydev: "${link}"`);
    } catch (err) {
      failed++;
      console.error(`fail  ${slug}: ${(err as Error).message}`);
    }
  }

  if (failed) {
    process.exit(1);
  }
}

main();