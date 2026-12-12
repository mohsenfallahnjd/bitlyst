import type { NextRequest } from "next/server";
import { loadMarkdownBySlug, loadNoteBySlug } from "@/lib/mdSource";
import { renderOgImage } from "@/lib/og";

const FALLBACK_TITLE = "Bite-sized JavaScript, React, and Next.js tips";

/** Share-card source. `kind` keeps a note slug from matching an article with the same name. */
function loadShareDoc(kind: string | null, slug: string) {
  if (kind === "note") {
    const note = loadNoteBySlug(slug);
    return note ? { title: note.title, tags: note.tags, readingTime: note.readingTime, label: "Note" } : null;
  }
  const post = loadMarkdownBySlug(slug);
  return post ? { title: post.title, tags: post.tags, readingTime: post.readingTime } : null;
}

export function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  const doc = slug ? loadShareDoc(searchParams.get("kind"), slug) : null;

  return renderOgImage({
    title: doc?.title ?? FALLBACK_TITLE,
    tags: doc?.tags,
    readingTime: doc?.readingTime,
    label: doc?.label,
  });
}
