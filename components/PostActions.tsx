"use client";

import { useEffect, useState } from "react";
import { formatCount } from "@/lib/format";
import { getPostBody } from "@/lib/postBody";
import { useStats } from "@/lib/useStats";
import ArticleBookmark from "./ArticleBookmark";
import ReadingProgress from "./ReadingProgress";
import ShareButton from "./ShareButton";
import { CommentIcon } from "./StatIcons";
import TOC from "./TOC";

/** 0..1 progress through #post-body (not the whole page). */
function useArticleProgress() {
  const [progress, setProgress] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    const measure = () => {
      frame = 0;
      const body = getPostBody();
      if (!body) {
        return;
      }
      const rect = body.getBoundingClientRect();
      const p = rect.height > 0 ? (window.innerHeight * 0.5 - rect.top) / rect.height : 0;
      const next = Math.min(1, Math.max(0, p));
      setProgress(next);
      const y = window.scrollY;
      if (next === 0 || rect.bottom < 80) {
        setShow(false);
      } else if (next >= 0.92 || y < lastY - 10) {
        setShow(true);
      } else if (y > lastY + 28) {
        setShow(false);
      }
      if (y < lastY - 10 || y > lastY + 28) {
        lastY = y;
      }
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return { progress, show };
}

function minutesLeft(progress: number, readingTime: number) {
  if (progress >= 0.98) {
    return "Finished";
  }
  const left = Math.max(1, Math.ceil(readingTime * (1 - progress)));
  return `${left} min left`;
}

function ProgressRing({ value }: { value: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 24 24" className="size-5 -rotate-90" aria-hidden>
      <circle cx="12" cy="12" r={r} fill="none" strokeWidth="2.5" className="stroke-gray-200 dark:stroke-gray-800" />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        className="stroke-amber-700 dark:stroke-amber-400 transition-[stroke-dashoffset] duration-150"
      />
    </svg>
  );
}

const iconBtn =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";

type Props = { slug: string; title: string; url: string; readingTime: number };

function ReactionIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
      <path d="M12 21 3.6 12.5a5.6 5.6 0 0 1 7.9-8l.5.6.5-.6a5.6 5.6 0 0 1 7.9 8Z" />
    </svg>
  );
}

export function PostActions({ slug, title, url, readingTime }: Props) {
  const comments = useStats()?.comments[slug] ?? 0;
  const { progress, show } = useArticleProgress();
  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  return (
    <>
      <ReadingProgress progress={progress} />
      <aside
        aria-label="Article navigation"
        className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] self-start overflow-y-auto lg:flex lg:flex-col lg:gap-4"
      >
        <TOC />
        <div className="shrink-0 border-t border-[var(--border)] pt-3 px-1 pb-1 text-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium tabular-nums">
              <ProgressRing value={progress} />
              {minutesLeft(progress, readingTime)}
            </span>
            <button
              type="button"
              className="rounded px-2 py-1 text-[var(--muted)] hover:text-[var(--accent)]"
              onClick={toTop}
              aria-label="Back to top"
            >
              Top ↑
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 text-xs [&>a]:justify-center [&>a]:px-1 [&>a]:text-[13px] [&>a]:bg-gray-100 dark:[&>a]:bg-gray-800 [&>a:hover]:text-[var(--accent)]">
            <a href="#comments" className={iconBtn}>
              <CommentIcon /> Discuss {comments > 0 && formatCount(comments)}
            </a>
            <a href="#reactions" className={iconBtn}>
              <ReactionIcon /> React
            </a>
          </div>
          <ArticleBookmark slug={slug} layout="rail" />
          <ShareButton title={title} url={url} className="mt-2 w-full min-h-10 justify-center" />
        </div>
      </aside>
      <div
        inert={!show}
        className={`fixed inset-x-0 bottom-0 z-50 lg:hidden pb-[env(safe-area-inset-bottom)] transform-gpu transition-transform duration-300 ease-out ${
          show ? "translate-y-0" : "translate-y-[calc(100%+1rem)] pointer-events-none"
        }`}
      >
        <div className="mx-auto w-[calc(100%-1rem)] max-w-md mb-3 flex min-h-11 items-center justify-between gap-1 rounded-full border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-lg shadow-black/5 px-2 py-1">
          <button type="button" onClick={toTop} className={iconBtn} aria-label="Back to top">
            <ProgressRing value={progress} />
            <span className="hidden min-[380px]:inline tabular-nums">{minutesLeft(progress, readingTime)}</span>
          </button>
          <div className="flex items-center [&>a]:min-h-11 [&>a]:min-w-11 [&>a]:justify-center">
            <a href="#reactions" className={iconBtn} aria-label="React to this post">
              <ReactionIcon />
            </a>
            <a href="#comments" className={iconBtn} aria-label="Comments">
              <CommentIcon />
              {comments > 0 && formatCount(comments)}
            </a>
            <ArticleBookmark slug={slug} layout="bar" />
            <ShareButton
              title={title}
              url={url}
              variant="icon"
              className="min-h-11 min-w-11 justify-center !shadow-none !ring-0 !bg-transparent"
            />
          </div>
        </div>
      </div>
    </>
  );
}
