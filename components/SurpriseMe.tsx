"use client";

import { useRouter } from "next/navigation";
import { READ_THRESHOLD, readState } from "@/lib/reader";

export default function SurpriseMe({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  if (!slugs.length) {
    return null;
  }
  function pick() {
    const { history } = readState();
    const unfinished = slugs.filter((slug) => (history[slug]?.p ?? 0) < READ_THRESHOLD);
    const pool = unfinished.length ? unfinished : slugs;
    router.push(`/p/${pool[Math.floor(Math.random() * pool.length)]}`);
  }
  return (
    <button
      type="button"
      onClick={pick}
      className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:text-[var(--accent)]"
    >
      <svg
        aria-hidden
        className="size-5 -rotate-12 text-[var(--accent)] motion-safe:transition-transform motion-safe:group-hover:rotate-[78deg]"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <circle cx="7.5" cy="7.5" r="1.6" />
        <circle cx="12" cy="12" r="1.6" />
        <circle cx="16.5" cy="16.5" r="1.6" />
      </svg>
      Surprise me
    </button>
  );
}
