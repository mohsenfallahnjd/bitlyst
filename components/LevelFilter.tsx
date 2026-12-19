"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const LEVELS = [
  {
    key: "beginner",
    label: "Beginner",
    active:
      "text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20",
  },
  {
    key: "intermediate",
    label: "Intermediate",
    active:
      "text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20",
  },
  {
    key: "advanced",
    label: "Advanced",
    active: "text-red-700 dark:text-red-400 border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20",
  },
];

const idle =
  "border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900";

export default function LevelFilter() {
  const sp = useSearchParams();
  return <LevelFilterView sort={sp.get("sort") ?? ""} level={sp.get("level")?.toLowerCase() ?? ""} />;
}

/** The filter for a known level, without reading the URL. Used as the prerendered fallback. */
export function LevelFilterView({ level, sort = "" }: { level: string; sort?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-semibold w-full">Difficulty</span>
      {LEVELS.map((l) => {
        const isActive = level === l.key;
        const params = new URLSearchParams();
        if (sort) {
          params.set("sort", sort);
        }
        if (!isActive) {
          params.set("level", l.key);
        }
        return (
          <Link
            key={l.key}
            scroll={false}
            aria-current={isActive ? "true" : undefined}
            href={params.size ? `/posts?${params}` : "/posts"}
            className={`inline-flex items-center min-h-9 text-xs rounded-full px-2 sm:px-3 py-1 border font-medium transition-colors ${isActive ? l.active : idle}`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}
