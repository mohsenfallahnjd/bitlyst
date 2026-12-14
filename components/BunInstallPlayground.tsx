"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type CacheMode = "warm" | "cold";
type ProjectSize = "small" | "medium" | "monorepo";

const SIZE_CONFIG: Record<ProjectSize, { label: string; files: number; mb: number }> = {
  small: { label: "Small (400 files)", files: 400, mb: 28 },
  medium: { label: "Medium (3,000 files)", files: 3000, mb: 190 },
  monorepo: { label: "Monorepo (12,000 files)", files: 12000, mb: 640 },
};

interface PhaseTimings {
  resolve: number;
  fetch: number;
  link: number;
}

interface SimState {
  running: boolean;
  npmElapsed: number;
  bunElapsed: number;
  npmDone: boolean;
  bunDone: boolean;
  npmPhase: "idle" | "resolve" | "fetch" | "link" | "done";
  bunPhase: "idle" | "resolve" | "fetch" | "link" | "done";
  npmFiles: number;
  bunFiles: number;
  npmCopiedMb: number;
  bunCopiedMb: number;
}

/**
 * Scaled visual animation timings (in ms) reflecting real-world ratios:
 * - Warm cache: Bun skips network and uses OS clonefile/hardlinks (tiny disk writes).
 * - Cold cache: Network fetch narrows the gap, but Bun still wins on parallel extraction + linking.
 */
function getTimings(cache: CacheMode, size: ProjectSize): { npm: PhaseTimings; bun: PhaseTimings } {
  const scale = size === "small" ? 0.55 : size === "medium" ? 1 : 1.75;
  if (cache === "warm") {
    return {
      npm: { resolve: 360 * scale, fetch: 180 * scale, link: 1450 * scale },
      bun: { resolve: 60 * scale, fetch: 30 * scale, link: 140 * scale },
    };
  }
  return {
    npm: { resolve: 480 * scale, fetch: 1150 * scale, link: 1450 * scale },
    bun: { resolve: 90 * scale, fetch: 620 * scale, link: 150 * scale },
  };
}

function phaseProgress(elapsed: number, t: PhaseTimings) {
  const total = t.resolve + t.fetch + t.link;
  if (elapsed >= total) {
    return { phase: "done" as const, linkRatio: 1, done: true, total };
  }
  if (elapsed < t.resolve) {
    return { phase: "resolve" as const, linkRatio: 0, done: false, total };
  }
  if (elapsed < t.resolve + t.fetch) {
    return { phase: "fetch" as const, linkRatio: 0, done: false, total };
  }
  return {
    phase: "link" as const,
    linkRatio: Math.min(1, (elapsed - t.resolve - t.fetch) / t.link),
    done: false,
    total,
  };
}

const PHASE_LABEL: Record<SimState["npmPhase"], string> = {
  idle: "Ready",
  resolve: "Reading lockfile & resolving…",
  fetch: "Downloading & extracting tarballs…",
  link: "Writing node_modules…",
  done: "Done",
};

const INITIAL_STATE: SimState = {
  running: false,
  npmElapsed: 0,
  bunElapsed: 0,
  npmDone: false,
  bunDone: false,
  npmPhase: "idle",
  bunPhase: "idle",
  npmFiles: 0,
  bunFiles: 0,
  npmCopiedMb: 0,
  bunCopiedMb: 0,
};

export default function BunInstallPlayground() {
  const [cache, setCache] = useState<CacheMode>("warm");
  const [size, setSize] = useState<ProjectSize>("medium");
  const [sim, setSim] = useState<SimState>(INITIAL_STATE);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    stop();
    setSim(INITIAL_STATE);
  }, [stop]);

  useEffect(() => () => stop(), [stop]);

  const run = useCallback(() => {
    stop();
    const { npm, bun } = getTimings(cache, size);
    const { files, mb } = SIZE_CONFIG[size];
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const n = phaseProgress(elapsed, npm);
      const b = phaseProgress(elapsed, bun);

      setSim({
        running: !(n.done && b.done),
        npmElapsed: Math.min(elapsed, n.total),
        bunElapsed: Math.min(elapsed, b.total),
        npmDone: n.done,
        bunDone: b.done,
        npmPhase: n.phase,
        bunPhase: b.phase,
        npmFiles: Math.round(n.linkRatio * files),
        bunFiles: Math.round(b.linkRatio * files),
        npmCopiedMb: Math.round(n.linkRatio * mb),
        bunCopiedMb: 0, // clonefile / hardlinks share existing disk blocks
      });

      if (!(n.done && b.done)) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [cache, size, stop]);

  const { npm, bun } = getTimings(cache, size);
  const npmTotal = npm.resolve + npm.fetch + npm.link;
  const bunTotal = bun.resolve + bun.fetch + bun.link;
  const speedup = sim.npmDone && sim.bunDone ? (npmTotal / bunTotal).toFixed(1) : null;
  const cfg = SIZE_CONFIG[size];

  const takeaway =
    cache === "warm"
      ? "With a warm cache, most of npm's time goes to copying files into node_modules. Bun asks the OS to clone or hardlink them from its global cache — copying 0 MB of extra data."
      : "On a cold cache, both tools have to wait on the network. Bun still finishes first because it extracts tarballs in parallel and skips byte-by-byte file copies.";

  return (
    <figure className="my-8 rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-200/70 dark:border-gray-800/80">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Interactive simulator
          </p>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Watch npm install vs. bun install build node_modules
          </p>
        </div>
        <button
          type="button"
          onClick={run}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 active:scale-[0.98] transition cursor-pointer"
        >
          {sim.running ? "Restart" : sim.npmDone ? "Run again" : "Run install"}
        </button>
      </div>

      {/* Controls */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
        <div className="space-y-1.5">
          <span className="block font-medium text-gray-500 dark:text-gray-400">Cache state</span>
          <div className="inline-flex w-full rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-white dark:bg-gray-950/60">
            {(
              [
                ["warm", "Warm cache (already downloaded)"],
                ["cold", "Cold cache (fresh machine)"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setCache(val);
                  reset();
                }}
                className={`flex-1 rounded-md px-2 py-1 font-medium transition cursor-pointer ${
                  cache === val
                    ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-medium text-gray-500 dark:text-gray-400">Project size</span>
          <div className="inline-flex w-full rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-white dark:bg-gray-950/60">
            {(["small", "medium", "monorepo"] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setSize(val);
                  reset();
                }}
                className={`flex-1 rounded-md px-2 py-1 font-medium capitalize transition cursor-pointer ${
                  size === val
                    ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Race panels */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* npm */}
        <div className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-950/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              npm install <span className="font-normal text-gray-500 dark:text-gray-400">(copies files)</span>
            </span>
            <span className="tabular-nums font-medium text-amber-600 dark:text-amber-400">
              {(sim.npmElapsed / 1000).toFixed(2)}s
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round((sim.npmElapsed / npmTotal) * 100))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
            <span>{PHASE_LABEL[sim.npmPhase]}</span>
            <span className="tabular-nums">
              {sim.npmFiles.toLocaleString()}/{cfg.files.toLocaleString()} files · {sim.npmCopiedMb} MB copied
            </span>
          </div>
        </div>

        {/* bun */}
        <div className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-950/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              bun install <span className="font-normal text-gray-500 dark:text-gray-400">(clonefile / hardlink)</span>
            </span>
            <span className="tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
              {(sim.bunElapsed / 1000).toFixed(2)}s
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round((sim.bunElapsed / bunTotal) * 100))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
            <span>{PHASE_LABEL[sim.bunPhase]}</span>
            <span className="tabular-nums">
              {sim.bunFiles.toLocaleString()}/{cfg.files.toLocaleString()} files · 0 MB copied
            </span>
          </div>
        </div>
      </div>

      {/* Takeaway */}
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-100/80 dark:bg-gray-900/70 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
        <span>{takeaway}</span>
        {speedup && (
          <span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
            Bun {speedup}× faster
          </span>
        )}
      </figcaption>
    </figure>
  );
}
