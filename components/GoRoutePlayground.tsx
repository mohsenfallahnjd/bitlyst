"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Workload = "cpu" | "io";
type FrontServer = "node" | "go";

const CONCURRENCY_OPTIONS = [1, 8, 24] as const;
type Concurrency = (typeof CONCURRENCY_OPTIONS)[number];

interface SimState {
  running: boolean;
  elapsedMs: number;
  nodeDone: number;
  goDone: number;
  nodeLaneProgress: number; // 0..1 for the active request on Node's 1 core (or I/O wait)
  goLaneProgress: number[]; // 0..1 for each of Go's 4 cores
  nodeFinishedAt: number | null;
  goFinishedAt: number | null;
}

const GO_CORES = 4;

/**
 * Simulated per-request timings (in visual animation ms) scaled to reflect
 * the real measured ratios:
 * - CPU-heavy: Go is ~1.8x faster per core AND uses 4 cores in parallel.
 * - DB / API I/O: both wait ~650ms on Postgres; runtime overhead is tiny.
 * - Node front server adds a small proxy hop for Go requests.
 */
function getTimings(workload: Workload, frontServer: FrontServer) {
  if (workload === "cpu") {
    return {
      nodePerReq: 420,
      goPerReq: 220 + (frontServer === "node" ? 70 : 0),
      nodeParallel: 1,
      goParallel: GO_CORES,
    };
  }
  return {
    nodePerReq: 680,
    goPerReq: 640 + (frontServer === "node" ? 45 : 0),
    nodeParallel: 24,
    goParallel: 24,
  };
}

function getTakeaway(workload: Workload, concurrency: Concurrency, frontServer: FrontServer): string {
  if (workload === "io") {
    return "Both routes spend almost all their time waiting on the database. Go finishes only a hair earlier — I/O wait drowns out the runtime difference.";
  }
  if (concurrency === 1) {
    return frontServer === "go"
      ? "With 1 CPU-heavy request, Go wins by ~2× from compiled machine code and skipping the Node.js hop."
      : "With 1 CPU-heavy request, Go is faster from compiled code, but the Node.js front server still adds a proxy hop.";
  }
  return frontServer === "go"
    ? `With ${concurrency} concurrent CPU-heavy requests, Node.js queues them behind 1 core while Go clears 4 at a time straight from the Go front server.`
    : `Go still clears 4 cores at once, but every request first hops through Node.js. Switch to the Go front server to remove that bottleneck.`;
}

const INITIAL_STATE: SimState = {
  running: false,
  elapsedMs: 0,
  nodeDone: 0,
  goDone: 0,
  nodeLaneProgress: 0,
  goLaneProgress: Array(GO_CORES).fill(0),
  nodeFinishedAt: null,
  goFinishedAt: null,
};

export default function GoRoutePlayground() {
  const [workload, setWorkload] = useState<Workload>("cpu");
  const [concurrency, setConcurrency] = useState<Concurrency>(8);
  const [frontServer, setFrontServer] = useState<FrontServer>("go");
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

  const runSimulation = useCallback(() => {
    stop();
    const { nodePerReq, goPerReq, nodeParallel, goParallel } = getTimings(workload, frontServer);
    const total = concurrency;
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;

      // Node.js progress
      const nodeBatches = Math.ceil(total / nodeParallel);
      const nodeTotalTime = nodeBatches * nodePerReq;
      const nodeCompletedBatches = Math.floor(elapsed / nodePerReq);
      const nodeDone = Math.min(total, nodeCompletedBatches * nodeParallel);
      const nodeLaneProgress = nodeDone >= total ? 1 : (elapsed % nodePerReq) / nodePerReq;
      const nodeFinishedAt = elapsed >= nodeTotalTime ? nodeTotalTime : null;

      // Go progress
      const goBatches = Math.ceil(total / goParallel);
      const goTotalTime = goBatches * goPerReq;
      const goCompletedBatches = Math.floor(elapsed / goPerReq);
      const goDone = Math.min(total, goCompletedBatches * goParallel);
      const remainingGo = total - goDone;
      const goBatchProgress = goDone >= total ? 1 : (elapsed % goPerReq) / goPerReq;
      const goLaneProgress = Array.from({ length: GO_CORES }, (_, i) => {
        if (goDone >= total) {
          return 1;
        }
        return i < remainingGo ? goBatchProgress : 0;
      });
      const goFinishedAt = elapsed >= goTotalTime ? goTotalTime : null;

      const done = nodeFinishedAt !== null && goFinishedAt !== null;

      setSim({
        running: !done,
        elapsedMs: Math.min(elapsed, Math.max(nodeTotalTime, goTotalTime)),
        nodeDone,
        goDone,
        nodeLaneProgress,
        goLaneProgress,
        nodeFinishedAt,
        goFinishedAt,
      });

      if (!done) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [workload, concurrency, frontServer, stop]);

  const speedup =
    sim.nodeFinishedAt && sim.goFinishedAt ? (sim.nodeFinishedAt / sim.goFinishedAt).toFixed(1) : null;

  return (
    <figure className="my-8 rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-surface-light dark:bg-surface-dark p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-200/70 dark:border-gray-800/80">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Interactive simulator
          </p>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Watch how Node.js vs. Go handle the same traffic
          </p>
        </div>
        <button
          type="button"
          onClick={runSimulation}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 active:scale-[0.98] transition cursor-pointer"
        >
          {sim.running ? "Restart" : sim.nodeDone > 0 ? "Run again" : "Send requests"}
        </button>
      </div>

      {/* Controls */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
        <div className="space-y-1.5">
          <span className="block font-medium text-gray-500 dark:text-gray-400">Workload</span>
          <div className="inline-flex w-full rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-white dark:bg-gray-950/60">
            {(
              [
                ["cpu", "CPU-heavy"],
                ["io", "DB / API I/O"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setWorkload(val);
                  reset();
                }}
                className={`flex-1 rounded-md px-2 py-1 font-medium transition cursor-pointer ${
                  workload === val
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
          <span className="block font-medium text-gray-500 dark:text-gray-400">Concurrent requests</span>
          <div className="inline-flex w-full rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-white dark:bg-gray-950/60">
            {CONCURRENCY_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setConcurrency(n);
                  reset();
                }}
                className={`flex-1 rounded-md px-2 py-1 font-medium tabular-nums transition cursor-pointer ${
                  concurrency === n
                    ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-medium text-gray-500 dark:text-gray-400">Front server</span>
          <div className="inline-flex w-full rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-white dark:bg-gray-950/60">
            {(
              [
                ["node", "Node.js"],
                ["go", "Go server"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setFrontServer(val);
                  reset();
                }}
                className={`flex-1 rounded-md px-2 py-1 font-medium transition cursor-pointer ${
                  frontServer === val
                    ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lanes */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Node.js panel */}
        <div className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-950/50 p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              route.ts <span className="font-normal text-gray-500 dark:text-gray-400">(Node.js · 1 core)</span>
            </span>
            <span className="tabular-nums font-medium text-gray-600 dark:text-gray-300">
              {sim.nodeDone}/{concurrency}
              {sim.nodeFinishedAt !== null && (
                <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                  {(sim.nodeFinishedAt / 1000).toFixed(2)}s
                </span>
              )}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-[11px] text-gray-400 dark:text-gray-500">
                {workload === "cpu" ? "Core 1" : "I/O wait"}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full bg-amber-500 transition-[width] duration-75"
                  style={{ width: `${Math.round(sim.nodeLaneProgress * 100)}%` }}
                />
              </div>
            </div>
            {workload === "cpu" && (
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                {sim.running && concurrency - sim.nodeDone > 1
                  ? `${concurrency - sim.nodeDone - 1} waiting in queue…`
                  : sim.nodeFinishedAt !== null
                    ? "Queue cleared"
                    : "Single-threaded event loop"}
              </p>
            )}
          </div>
        </div>

        {/* Go panel */}
        <div className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-950/50 p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              route.go{" "}
              <span className="font-normal text-gray-500 dark:text-gray-400">
                (Go · {workload === "cpu" ? `${GO_CORES} cores` : "parallel I/O"})
              </span>
            </span>
            <span className="tabular-nums font-medium text-gray-600 dark:text-gray-300">
              {sim.goDone}/{concurrency}
              {sim.goFinishedAt !== null && (
                <span className="ml-1.5 text-emerald-600 dark:text-emerald-400">
                  {(sim.goFinishedAt / 1000).toFixed(2)}s
                </span>
              )}
            </span>
          </div>

          <div className="space-y-1.5">
            {sim.goLaneProgress.map((prog, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-[11px] text-gray-400 dark:text-gray-500">Core {idx + 1}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-[width] duration-75 ${
                      frontServer === "node" && prog > 0 && prog < 0.25 ? "bg-amber-400" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.round(prog * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Takeaway */}
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-100/80 dark:bg-gray-900/70 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
        <span>{getTakeaway(workload, concurrency, frontServer)}</span>
        {speedup && (
          <span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
            Go {speedup}× faster
          </span>
        )}
      </figcaption>
    </figure>
  );
}
