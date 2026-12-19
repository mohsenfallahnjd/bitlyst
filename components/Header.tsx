import Link from "next/link";
import NavLinks from "@/components/NavLinks";
import SearchShortcut from "@/components/SearchShortcut";
import { SniplyRoundedMark } from "@/components/sniply-typography-icons/SniplyIcons";
import ThemeToggle from "@/components/ThemeToggle";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-background-light/90 dark:bg-background-dark/90 backdrop-blur-md">
      <SearchShortcut />
      <div className="container flex items-center justify-between gap-2 h-16">
        <Link href="/" className="group flex items-center gap-2">
          <SniplyRoundedMark size={32} className="motion-safe:transition-transform motion-safe:group-hover:-rotate-6" />
          <span className="text-2xl font-extrabold tracking-[-0.06em] text-foreground-light dark:text-foreground-dark">
            Bitlyst
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 md:gap-3" aria-label="Main">
          <NavLinks />
          <Link
            href="/search"
            aria-label="Search"
            className="site-tool max-md:-order-2 md:w-auto md:gap-2 md:border md:border-[var(--border)] md:px-3"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" className="size-4" aria-hidden>
              <path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z" />
            </svg>
            <span className="hidden lg:inline text-sm">Search</span>
            <kbd className="hidden md:inline font-mono text-xs" aria-hidden>
              ⌘ K
            </kbd>
          </Link>
          <Link
            href="/posts?sort=reading"
            aria-label="Reading list"
            title="Reading list"
            className="site-tool max-md:-order-2"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-[19px]"
              aria-hidden
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            >
              <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z" />
            </svg>
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
