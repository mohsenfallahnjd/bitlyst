"use client";

import { useEffect, useState } from "react";
import { getUserId } from "@/lib/userUtils";

const reactions = [
  ["like", "👍", "Helpful"],
  ["love", "❤️", "Loved it"],
  ["fire", "🔥", "Inspiring"],
  ["think", "🤔", "Thought-provoking"],
  ["wow", "😮", "Surprising"],
] as const;
type Reaction = (typeof reactions)[number][0];
type Snapshot = { counts: Record<Reaction, number>; userReactions: Reaction[] };

export default function PostEngagement({ postSlug }: { postSlug: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState("");
  const url = `/api/reactions/${postSlug}`;
  useEffect(() => {
    const controller = new AbortController();
    const id = getUserId();
    setUser(id);
    setError("");
    setSnapshot(null);
    fetch(`${url}?user=${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error();
        }
        const data = await res.json();
        if (!controller.signal.aborted) {
          setSnapshot(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Reactions couldn’t load.");
        }
      });
    return () => controller.abort();
  }, [url, attempt]);

  async function toggle(type: Reaction) {
    if (!snapshot || busy) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user,
          reactionType: type,
          action: snapshot.userReactions.includes(type) ? "remove" : "add",
        }),
      });
      if (!res.ok) {
        throw new Error();
      }
      const data = await res.json();
      setSnapshot({ counts: data.reactions, userReactions: data.userReactions });
    } catch {
      setError("Your reaction couldn’t be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      id="reactions"
      aria-label="Reactions"
      className="scroll-mt-24 flex flex-wrap items-center justify-between gap-3"
    >
      <h2 className="text-sm font-medium text-[var(--muted)]" aria-live="polite">
        {snapshot?.userReactions.length ? "Thanks for the reaction!" : "How did this land?"}
      </h2>
      {(!error || snapshot) && (
        <div
          className="flex flex-wrap gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800/60"
          aria-busy={!snapshot || busy}
        >
          {reactions.map(([type, emoji, label]) => {
            const count = snapshot?.counts[type] ?? 0;
            return (
              <button
                key={type}
                type="button"
                disabled={!snapshot || busy}
                onClick={() => toggle(type)}
                title={label}
                aria-label={`${label} reaction, ${count}`}
                aria-pressed={snapshot?.userReactions.includes(type) ?? false}
                className="group inline-flex items-center justify-center gap-1 min-h-11 min-w-11 px-2 rounded-xl hover:bg-[var(--surface)] aria-pressed:bg-[var(--surface)] aria-pressed:ring-1 aria-pressed:ring-[var(--accent)] aria-pressed:text-[var(--accent)] disabled:cursor-wait"
              >
                <span
                  aria-hidden
                  className="text-lg motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-125 motion-safe:group-active:scale-90"
                >
                  {emoji}
                </span>
                {count > 0 && <span className="text-xs tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>
      )}
      {error && (
        <p role="status" className="text-sm text-[var(--muted)]">
          {error}{" "}
          {!snapshot && (
            <button type="button" className="underline underline-offset-4" onClick={() => setAttempt((n) => n + 1)}>
              Retry
            </button>
          )}
        </p>
      )}
    </section>
  );
}
