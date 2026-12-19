"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { label: "Articles", href: "/posts" },
  { label: "Notes", href: "/notes" },
  { label: "Series", href: "/series" },
  { label: "Topics", href: "/tags" },
  { label: "About", href: "/about" },
];

export default function NavLinks() {
  const pathname = usePathname();
  const links = NAV.map(({ href, label }) => {
    const active =
      pathname === href || pathname.startsWith(`${href}/`) || (href === "/posts" && pathname.startsWith("/p/"));
    return (
      <Link
        key={href}
        href={href}
        aria-current={pathname === href ? "page" : active ? "location" : undefined}
        onClick={(e) => e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()}
        className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[var(--muted)] hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[var(--fg)] aria-[current]:bg-[var(--accent-soft)] aria-[current]:text-[var(--accent)] md:min-h-9"
      >
        {label}
      </Link>
    );
  });
  return (
    <>
      <div className="hidden md:flex">{links}</div>
      <button type="button" className="site-tool md:hidden" aria-label="Navigation menu" popoverTarget="site-menu">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>
      <div
        id="site-menu"
        popover="auto"
        className="fixed inset-auto top-16 right-4 m-0 w-56 max-h-[calc(100dvh-5rem)] overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--fg)] shadow-xl md:hidden"
      >
        {links}
      </div>
    </>
  );
}
