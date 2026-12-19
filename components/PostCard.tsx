import Image from "next/image";
import { COVER_PLACEHOLDER_BG } from "@/lib/cover";
import type { PostSummary } from "@/lib/mdSource";
import CoverArt from "./CoverArt";
import PostTransition from "./PostTransition";
import PreloadCoverLink from "./PreloadCoverLink";
import ReadBadge from "./ReadBadge";
import { PostCounts } from "./StatCounts";

export function shortDate(iso?: string) {
  if (!iso) {
    return "";
  }
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function PostStatsLine({ post }: { post: PostSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
      {post.publishedTime && <time dateTime={post.publishedTime}>{shortDate(post.publishedTime)}</time>}
      {post.readingTime && <span>{post.readingTime} min read</span>}
      <PostCounts slug={post.slug} />
      <ReadBadge slug={post.slug} publishedTime={post.publishedTime} />
    </div>
  );
}

const THUMB =
  "mt-0.5 aspect-[3/2] w-[88px] sm:w-[144px] shrink-0 rounded-lg border border-gray-200/70 dark:border-gray-800 object-cover";

export default function PostCard({
  post,
  layout = "row",
  resume = false,
}: {
  post: PostSummary;
  layout?: "feature" | "row";
  resume?: boolean;
}) {
  const feature = layout === "feature";
  const coverClass = feature ? "aspect-[1200/630] w-full rounded-lg object-cover" : THUMB;
  return (
    <article
      className={
        feature ? "group/card min-w-0" : "post-card group/card border-b border-[var(--border)] last:border-b-0"
      }
    >
      <PreloadCoverLink
        href={`/p/${post.slug}${resume ? "#resume" : ""}`}
        cover={post.cover}
        className={feature ? "flex flex-col-reverse gap-4" : "flex items-start gap-4 py-6 sm:gap-6"}
      >
        <div className="min-w-0 flex-1">
          {feature && <p className="mb-2 font-mono text-xs text-[var(--accent)]">#{post.tags?.[0] ?? "engineering"}</p>}
          <PostTransition slug={post.slug} part="title">
            <h3
              className={`font-bold tracking-tight text-pretty group-hover/card:text-[var(--accent)] transition-colors ${feature ? "text-[1.35rem] leading-tight" : "text-base sm:text-xl leading-snug"}`}
            >
              {post.title}
            </h3>
          </PostTransition>
          {!feature && post.summary && (
            <PostTransition slug={post.slug} part="summary">
              <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400 leading-relaxed hidden sm:line-clamp-2">
                {post.summary}
              </p>
            </PostTransition>
          )}
          <div className="mt-2.5">
            <PostStatsLine post={post} />
          </div>
        </div>
        <PostTransition slug={post.slug} part="cover">
          {post.cover ? (
            <Image
              src={post.cover}
              alt=""
              width={feature ? 720 : 288}
              height={feature ? 378 : 192}
              sizes={feature ? "(min-width: 768px) 22rem, 100vw" : "(min-width: 640px) 144px, 88px"}
              className={`${coverClass} ${COVER_PLACEHOLDER_BG}`}
            />
          ) : (
            <CoverArt tags={post.tags} variant={feature ? "hero" : "thumb"} className={coverClass} />
          )}
        </PostTransition>
      </PreloadCoverLink>
    </article>
  );
}
