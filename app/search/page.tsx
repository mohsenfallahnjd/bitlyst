import type { Metadata } from "next";
import { Suspense } from "react";
import PageIntro from "@/components/PageIntro";
import { loadMarkdownDocs, loadNoteDocs } from "@/lib/mdSource";
import { searchDocs } from "@/lib/search";
import { getAllViews } from "@/lib/stats";
import { getAllTopics } from "@/lib/tags";
import SearchClient from "./SearchClient";

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-[42rem] space-y-6">
      <PageIntro title="Search" sprite="lens">
        Look up a topic, a tool, or that error you keep seeing.
      </PageIntro>
      {/* the query is only known at request time — everything above prerenders */}
      <Suspense
        fallback={<div className="h-12 rounded-xl border border-gray-200 dark:border-gray-700 animate-pulse" />}
      >
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const awaited = await searchParams;
  const initialQuery = String(awaited?.q ?? "")
    .trim()
    .slice(0, 120);
  const docs = loadMarkdownDocs();
  const results = initialQuery
    ? searchDocs(initialQuery, [
        ...docs.map((doc) => ({ ...doc, kind: "article" as const })),
        ...loadNoteDocs().map((doc) => ({ ...doc, kind: "note" as const })),
      ])
    : [];
  const views = initialQuery ? {} : await getAllViews();
  const popular = initialQuery
    ? []
    : [...docs]
        .sort((a, b) => (views[b.slug] ?? 0) - (views[a.slug] ?? 0))
        .slice(0, 5)
        .map(({ slug, title, readingTime }) => ({ slug, title, readingTime }));
  const topTags = getAllTopics(docs)
    .slice(0, 12)
    .map((topic) => topic.name);
  return <SearchClient results={results} initialQuery={initialQuery} popular={popular} topTags={topTags} />;
}

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const awaited = await searchParams;
  const q = (awaited?.q || "").toString().trim().slice(0, 120);
  const title = q ? `Search: ${q}` : "Search";
  const description = q
    ? `Search results for "${q}" on Bitlyst. Find posts matching your query.`
    : "Search Bitlyst articles and notes by title, topic, or text.";
  const url = q ? `https://bitlyst.blog/search?q=${encodeURIComponent(q)}` : "https://bitlyst.blog/search";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}
