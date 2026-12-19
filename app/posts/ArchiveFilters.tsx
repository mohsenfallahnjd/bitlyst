"use client";

import { type ReactNode, useState } from "react";

export default function ArchiveFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="archive-options"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full rounded-lg border border-[var(--border)] px-4 min-h-11 text-sm font-medium lg:hidden"
      >
        Topics and difficulty
        <span aria-hidden className="text-xl text-[var(--accent)]">
          {open ? "−" : "+"}
        </span>
      </button>
      <div id="archive-options" className={`space-y-5 pt-4 lg:pt-0 ${open ? "" : "hidden lg:block"}`}>
        {children}
      </div>
    </aside>
  );
}
