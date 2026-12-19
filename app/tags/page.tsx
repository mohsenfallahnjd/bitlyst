import type { Metadata } from "next";
import PageIntro from "@/components/PageIntro";
import { pageMetadata } from "@/lib/publication";
import { getAllTopics } from "@/lib/tags";
import TopicBrowser from "./TopicBrowser";

export const metadata: Metadata = pageMetadata(
  "/tags",
  "Topics",
  "Find articles by topic, including JavaScript, React, TypeScript, browser APIs, performance, and software design."
);

export default function TopicsPage() {
  const topics = getAllTopics();
  return (
    <div className="space-y-8">
      <PageIntro title="Topics" sprite="twisty">
        Pick a subject or narrow the list as you type.
      </PageIntro>
      <TopicBrowser topics={topics} />
    </div>
  );
}
