"use client";
import { useState } from "react";

const field =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base placeholder:text-[var(--muted)] focus:border-[var(--accent)]";

export default function CommentForm({ slug }: { slug: string }) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const body = String(data.get("body") ?? "").trim();
    if (!name || body.length < 3) {
      setError("Enter your name and at least three characters for your comment.");
      return;
    }
    setStatus("sending");
    setError("");
    const response = await fetch(`/api/comments/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, body, email: data.get("email") }),
    }).catch(() => null);
    if (response?.ok) {
      setStatus("done");
      return;
    }
    setStatus("idle");
    setError(
      response?.status === 429
        ? "Please wait a few minutes before trying again."
        : "Your comment wasn’t sent. Please try again."
    );
  }
  if (status === "done") {
    return (
      <p role="status" className="rounded-xl bg-[var(--accent-soft)] p-4 text-sm">
        Thanks! I’ll review your comment before it goes live.
      </p>
    );
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={status === "sending"} className="min-w-0 space-y-4">
        <textarea
          name="body"
          required
          minLength={3}
          maxLength={2000}
          rows={expanded ? 4 : 2}
          onFocus={() => setExpanded(true)}
          aria-label="Your comment"
          placeholder="Leave a comment…"
          className={`${field} block resize-y rounded-xl p-4`}
        />
        <div hidden={!expanded} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">
              Name
              <input className={field} name="name" autoComplete="name" required maxLength={80} />
            </label>
            <label className="space-y-1 text-sm font-medium">
              Email <span className="font-normal text-[var(--muted)]">(optional)</span>
              <input className={field} type="email" name="email" autoComplete="email" maxLength={200} />
            </label>
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted)]">Comments appear after review.</p>
            <button type="submit" className="primary-action">
              {status === "sending" ? "Sending…" : "Post comment"}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
