import { cacheLife } from "next/cache";
import Link from "next/link";

import { SniplyRoundedMark } from "@/components/sniply-typography-icons/SniplyIcons";

type FooterLink = {
  label: string;
  href: string;
  plain?: boolean;
  external?: boolean;
};

const GROUPS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Articles", href: "/posts" },
      { label: "Notes", href: "/notes" },
      { label: "Series", href: "/series" },
      { label: "Topics", href: "/tags" },
    ],
  },
  {
    title: "More",
    links: [
      { label: "About", href: "/about" },
      { label: "Search", href: "/search" },
      { label: "Links", href: "/links" },
      { label: "Sync devices", href: "/sync" },
    ],
  },
  {
    title: "Follow",
    links: [
      // a feed file, not a page: a <Link> would prefetch it as an RSC payload
      { label: "Newsletter", href: "/about#subscribe" },
      { label: "RSS", href: "/rss.xml", plain: true },

      { label: "GitHub", href: "https://github.com/mohsenfallahnjd/bitlyst", external: true },
      { label: "X", href: "https://x.com/themohsenme", external: true },
    ],
  },
];

/** Current year, recomputed monthly — reading the clock directly would block prerendering. */
async function CopyrightYear() {
  "use cache";
  cacheLife("max");
  return <>{new Date().getFullYear()}</>;
}

const linkClass =
  "inline-flex items-center min-h-9 text-sm text-[var(--muted)] hover:text-[var(--accent)] transition-colors";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] mt-12 sm:mt-20">
      <div className="container py-12 grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="space-y-2.5 max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight">
            <SniplyRoundedMark size={28} />
            Bitlyst
          </Link>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            A developer’s notebook on JavaScript, browsers, and the bugs that make good stories.
          </p>
          <p className="pt-2 text-xs text-[var(--muted)]">
            © <CopyrightYear />{" "}
            <Link href="/about" className="hover:underline">
              Mohsen Fallahnejad
            </Link>{" "}
            ·{" "}
            <a href="/llms.txt" className="hover:underline">
              llms.txt
            </a>
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-4 sm:gap-12">
          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--muted)]">{group.title}</p>
              <ul className="space-y-0.5">
                {group.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        {l.label}
                      </a>
                    ) : l.plain ? (
                      <a href={l.href} className={linkClass}>
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className={linkClass}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
