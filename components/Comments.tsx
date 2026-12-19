import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import CommentForm from "./CommentForm";
import PixelSprite from "./PixelSprite";

/** Approved comments for a post — cached, and invalidated when a comment is approved or deleted. */
async function getApprovedComments(slug: string) {
  "use cache";
  // no timer: approving or deleting a comment calls revalidateTag("comments")
  cacheLife("max");
  cacheTag("comments");
  try {
    return await prisma.comment.findMany({
      where: { slug, approved: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, body: true, createdAt: true },
    });
  } catch (err) {
    console.error("getApprovedComments failed:", err);
    return [];
  }
}

export default async function Comments({ slug, prompt }: { slug: string; prompt: string }) {
  const comments = await getApprovedComments(slug);

  return (
    <section id="comments" className="scroll-mt-24 space-y-5">
      <div className="flex items-center gap-3">
        <PixelSprite name="twisty" size={48} className="shrink-0" />
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            {comments.length ? `Discussion (${comments.length})` : "Your turn"}
          </h2>
          <p className="text-sm text-[var(--muted)] text-pretty">{prompt}</p>
        </div>
      </div>
      {comments.length > 0 && (
        <div className="space-y-6 mb-8">
          {comments.map((c: { id: string; name: string; body: string; createdAt: Date }) => (
            <div key={c.id}>
              <div className="flex flex-wrap items-baseline gap-2 mb-1 [overflow-wrap:anywhere]">
                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{c.name}</span>
                <span className="text-[11px] text-[var(--muted)]">
                  {new Date(c.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </span>
              </div>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">{c.body}</p>
            </div>
          ))}
        </div>
      )}

      <CommentForm slug={slug} />
    </section>
  );
}
