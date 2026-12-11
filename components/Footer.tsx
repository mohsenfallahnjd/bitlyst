import { cacheLife } from "next/cache";
import Link from "next/link";

type FooterLink = {
  label: string;
  href: string;
  plain?: boolean;
  external?: boolean;
};

const GROUPS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Publication",
    links: [
      { label: "Articles", href: "/posts" },
      { label: "Lab", href: "/lab" },
      { label: "Notes", href: "/notes" },
      { label: "Series", href: "/series" },
      { label: "Topics", href: "/tags" },
    ],
  },
  {
    title: "Site",
    links: [
      { label: "About", href: "/about" },
      { label: "Links", href: "/links" },
      { label: "Sync devices", href: "/sync" },
    ],
  },
  {
    title: "Feeds & Social",
    links: [
      // a feed file, not a page: a <Link> would prefetch it as an RSC payload
      { label: "RSS", href: "/rss.xml", plain: true },
      { label: "llms.txt", href: "/llms.txt", plain: true },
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
  "text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors";

export default function Footer() {
  return (
    <footer className="border-t border-gray-200/70 dark:border-gray-800/60 mt-24">
      <div className="container py-12 grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="space-y-2.5 max-w-sm">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Bitlyst</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            Engineering beyond the surface. Technical explorations on frontend architecture, JavaScript internals, and
            software engineering. Follow via{" "}
            <a href="/rss.xml" className="text-brand-600 dark:text-brand-400 hover:underline underline-offset-2">
              RSS
            </a>{" "}
            or the newsletter.
          </p>
          <p className="pt-2 text-xs text-gray-400 dark:text-gray-500">
            © <CopyrightYear /> Mohsen Fallahnejad
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-3 gap-8 sm:gap-12">
          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                {group.title}
              </p>
              <ul className="space-y-2">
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
