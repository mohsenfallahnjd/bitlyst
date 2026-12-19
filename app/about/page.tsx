import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import DonatePrompt from "@/components/DonatePrompt";
import FeaturedBadge from "@/components/FeaturedBadge";
import NewsletterForm from "@/components/NewsletterForm";

import PixelSprite from "@/components/PixelSprite";
import TopicRequest from "@/components/TopicRequest";
import { loadMarkdownDocs } from "@/lib/mdSource";
import { jsonLd, pageMetadata } from "@/lib/publication";

import { getAllTopics } from "@/lib/tags";

export const metadata: Metadata = pageMetadata(
  "/about",
  "About",
  "Meet Mohsen Fallahnejad, the author of Bitlyst, and explore his writing on frontend architecture, browser internals, and software design.",
  "profile"
);

const LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/mohsenfallahnjd",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/mohsenfallahnjd/",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z" />
      </svg>
    ),
  },
  {
    label: "X / Twitter",
    href: "https://x.com/themohsenme",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M9.294 7.293 14.99 0h-1.35L8.67 6.36 4.38 0H0l5.977 8.7L0 16h1.35l5.228-6.082L11.62 16H16zM6.21 8.779l-.606-.867L1.83.99h2.075l3.89 5.568.606.867 5.054 7.232h-2.075z" />
      </svg>
    ),
  },
  {
    label: "Website",
    href: "https://themohsen.me",
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
        <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM4.5 7.5a.5.5 0 0 0 0 1h5.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3a.5.5 0 0 0 0-.708l-3-3a.5.5 0 1 0-.708.708L10.293 7.5Z" />
      </svg>
    ),
  },
];

export default function AboutPage() {
  const posts = loadMarkdownDocs();
  const topics = getAllTopics(posts).slice(0, 12);
  const featuredPosts = posts.filter((post) => post.featuredIn?.length);
  return (
    <div className="mx-auto max-w-[46rem] space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            mainEntity: {
              "@type": "Person",
              name: "Mohsen Fallahnejad",
              url: "https://themohsen.me",
              image: "https://bitlyst.blog/mohsen-pic.png",
              jobTitle: "Frontend developer",
              sameAs: LINKS.map((l) => l.href),
              knowsAbout: topics.map((t) => t.name),
            },
          }),
        }}
      />

      <header className="space-y-6">
        <p className="section-label">About Bitlyst</p>
        <div className="flex flex-col-reverse items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <h1 className="page-title">
              Hey, I’m Mohsen<span className="text-[var(--accent)]">.</span>
            </h1>
            <p className="text-lg text-[var(--muted)]">Mohsen Fallahnejad · Frontend developer</p>
          </div>
          <Image
            src="/mohsen-pic.png"
            width={128}
            height={128}
            alt="Mohsen Fallahnejad"
            className="size-24 -rotate-3 rounded-[28%] object-cover sm:size-32 motion-safe:transition-transform hover:rotate-0"
            preload
          />
        </div>
        <div className="space-y-4 text-pretty text-lg leading-relaxed">
          <p>Bitlyst is where I write down the answers to “Wait, why did it do that?”</p>
          <p className="text-[var(--muted)]">
            Sometimes it’s a React component that renders twice. Sometimes it’s a bug that only shows up in CI. I shrink
            the problem until it fits in a small example you can try.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer me"
              className="inline-flex min-h-10 items-center gap-2 text-sm font-medium hover:text-[var(--accent)]"
            >
              {link.icon}
              {link.label}
            </a>
          ))}
        </div>
      </header>

      <section className="space-y-4 border-t border-[var(--border)] pt-8">
        <h2 className="text-xl font-bold tracking-tight">Pick a rabbit hole</h2>
        <div className="divide-y divide-[var(--border)]">
          {(
            [
              ["try-catch-misses-promises", "oops", "Why did my error escape try/catch?"],
              ["works-on-my-machine", "rivet", "It works on my machine. Now what?"],
              ["life-in-the-ai-age", "scout", "Did AI just promise a Friday release?"],
            ] as const
          ).map(([slug, sprite, question]) => (
            <Link
              key={slug}
              href={`/p/${slug}`}
              className="group flex items-center gap-3 py-3 hover:text-[var(--accent)]"
            >
              <PixelSprite
                name={sprite}
                size={40}
                animate={false}
                className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110"
              />
              <span className="flex-1 font-medium leading-snug">{question}</span>
              <span aria-hidden className="text-[var(--accent)]">
                ↗
              </span>
            </Link>
          ))}
        </div>
        {featuredPosts.length > 0 && (
          <details>
            <summary className="cursor-pointer py-2 text-sm font-medium">
              Featured elsewhere ({featuredPosts.length})
            </summary>
            <ul className="divide-y divide-[var(--border)]">
              {featuredPosts.map((post) => (
                <li key={post.slug} className="py-3">
                  <Link href={`/p/${post.slug}`} className="font-semibold hover:underline">
                    {post.title}
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {post.featuredIn?.map((feature) => (
                      <FeaturedBadge key={feature.url} feature={feature} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
      <div id="subscribe" className="scroll-mt-24">
        <NewsletterForm />
      </div>
      <DonatePrompt />
      <details className="border-t border-[var(--border)] pt-5">
        <summary className="cursor-pointer py-2 font-semibold">Suggest a topic</summary>
        <TopicRequest description="Tell me what you’ve tried and where you got stuck." submitLabel="Send idea" />
      </details>
    </div>
  );
}
