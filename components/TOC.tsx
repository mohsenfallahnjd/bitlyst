"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getPostBody } from "@/lib/postBody";

type Item = { id: string; text: string };

function cleanHeadingText(text: string) {
  return (
    text
      .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, "")
      .replace(/#\s*$/, "") // hover anchor link
      .replace(/\s+/g, " ")
      .trim() || text
  );
}

// scoped to the post on screen: hidden, previously visited posts stay in the DOM with the same heading ids
function visibleHeadings() {
  return Array.from(getPostBody()?.querySelectorAll<HTMLElement>("h2[id]") ?? []);
}

function TOCList({ items, activeId, onNavigate }: { items: Item[]; activeId: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5 border-l border-gray-200/80 dark:border-gray-800">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onNavigate}
              aria-current={isActive ? "location" : undefined}
              className={[
                "block border-l-2 -ml-px py-1.5 pl-3 pr-2 text-sm leading-snug [overflow-wrap:anywhere] transition-colors",
                isActive
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] rounded-r-lg font-medium text-[var(--accent)]"
                  : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200",
              ].join(" ")}
            >
              <span className="line-clamp-2">{item.text}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function TOC({ collapsible = false }: { collapsible?: boolean }) {
  const [sectionItems, setSectionItems] = useState<Item[]>([]);
  const [activeSectionId, setActiveId] = useState("");
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const headings = visibleHeadings();
    setSectionItems(headings.map((el) => ({ id: el.id, text: cleanHeadingText(el.innerText) })));
    let frame = 0;
    const measure = () => {
      frame = 0;
      const active = headings.findLast((el) => el.getBoundingClientRect().top <= 110);
      setActiveId(active?.id ?? "");
    };
    const update = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const list = nav.current;
    if (!list) {
      return;
    }
    const link = list.querySelector<HTMLElement>("[aria-current]");
    if (!activeSectionId || !link) {
      list.scrollTop = 0;
      return;
    }
    const keepVisible = () => {
      const offset = link.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0 || offset + link.offsetHeight > list.clientHeight) {
        list.scrollTop += offset + (link.offsetHeight - list.clientHeight) / 2;
      }
    };
    keepVisible();
    const observer = new ResizeObserver(keepVisible);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeSectionId]);

  // Collapse before the browser calculates the fragment position.
  const closeMenu = () => flushSync(() => setOpen(false));

  if (!sectionItems.length) {
    return null;
  }

  const activeLabel = sectionItems.find((item) => item.id === activeSectionId)?.text;

  if (collapsible) {
    return (
      <div className="rounded-lg border border-gray-200/80 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
          aria-expanded={open}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              On this page
            </p>
            {!open && activeLabel && (
              <p className="mt-0.5 truncate text-sm text-gray-700 dark:text-gray-200">{activeLabel}</p>
            )}
          </div>
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden
            className={`size-4 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path d="M4.427 6.427a.75.75 0 0 1 1.06 0L8 8.94l2.513-2.513a.75.75 0 0 1 1.06 1.06l-3.043 3.043a.75.75 0 0 1-1.06 0L4.427 7.487a.75.75 0 0 1 0-1.06Z" />
          </svg>
        </button>

        {open && (
          <nav className="border-t border-gray-200/80 px-1 py-2 dark:border-gray-800">
            <TOCList items={sectionItems} activeId={activeSectionId} onNavigate={closeMenu} />
          </nav>
        )}
      </div>
    );
  }

  return (
    <nav aria-label="Table of contents" className="flex min-h-24 flex-col">
      <p className="section-label shrink-0 pl-1 pb-3">On this page</p>
      <div ref={nav} className="min-h-0 overflow-y-auto">
        <TOCList items={sectionItems} activeId={activeSectionId} />
      </div>
    </nav>
  );
}
