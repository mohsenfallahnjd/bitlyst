import type { Metadata } from "next";
import { Suspense } from "react";
import BlogList, { BlogListView } from "@/app/_components/BlogList";
import LevelFilter, { LevelFilterView } from "@/components/LevelFilter";
import PageIntro from "@/components/PageIntro";
import { TotalReads } from "@/components/StatCounts";
import TagsFilter from "@/components/TagsFilter";
import { loadMarkdownDocs, toSummary } from "@/lib/mdSource";
import { pageMetadata } from "@/lib/publication";
import { getAllTopics } from "@/lib/tags";

import ArchiveFilters from "./ArchiveFilters";

export const metadata: Metadata = pageMetadata(
  "/posts",
  "Articles",
  "Browse JavaScript, React, and Next.js tutorials, engineering essays, and release news. Filter by difficulty or sort by readership and discussion."
);

export default async function BlogIndex() {
  const all = loadMarkdownDocs();
  const topics = getAllTopics(all);
  const posts = all.map(toSummary);

  return (
    <div className="space-y-7">
      <PageIntro title="Articles" sprite="folio">
        {all.length} articles · {topics.length} topics
        <TotalReads prefix=" · " exact />
      </PageIntro>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
        <ArchiveFilters>
          <div className="space-y-3">
            <h2 className="font-semibold">Browse by topic</h2>
            <TagsFilter topics={topics} />
          </div>
          <Suspense fallback={<LevelFilterView level="" />}>
            <LevelFilter />
          </Suspense>
        </ArchiveFilters>
        <section className="min-w-0 lg:col-start-1 lg:row-start-1" aria-label="Articles">
          <Suspense fallback={<BlogListView posts={posts} level="" sort="" />}>
            <BlogList posts={posts} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
