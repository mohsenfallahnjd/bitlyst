import Link from "next/link";
import PixelSprite from "@/components/PixelSprite";
import SurpriseMe from "@/components/SurpriseMe";
import { loadMarkdownDocs } from "@/lib/mdSource";

export default function NotFound() {
  const posts = loadMarkdownDocs();
  const latest = posts.slice(0, 4);

  return (
    <div className="mx-auto max-w-[36rem] space-y-10 py-12">
      <div className="space-y-3">
        <PixelSprite name="oops" size={80} />
        <p className="section-label">404</p>
        <h1 className="page-title">This page slipped away.</h1>
        <p className="text-gray-500 dark:text-gray-400">Try a search, pick a recent article, or let the dice decide.</p>
      </div>

      <form action="/search" method="GET" className="flex gap-2">
        <input
          name="q"
          type="search"
          required
          placeholder="Search Bitlyst…"
          aria-label="Search Bitlyst"
          className="min-w-0 flex-1 rounded-lg border border-gray-200 dark:border-gray-800 bg-surface-light dark:bg-surface-dark px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:border-[var(--accent)]"
        />
        <button type="submit" className="primary-action">
          Search
        </button>
      </form>

      <div>
        <div className="flex flex-wrap justify-between items-center">
          <h2 className="font-semibold">Latest articles</h2>
          <SurpriseMe slugs={posts.map((post) => post.slug)} />
        </div>
        <ul>
          {latest.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/p/${p.slug}`}
                className="group block border-b border-gray-200/70 dark:border-gray-800/60 py-3 text-sm font-medium text-gray-800 dark:text-gray-200 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
        >
          ← Back home
        </Link>
      </div>
    </div>
  );
}
