// Reproducible V8 Packed vs. Holey Arrays benchmark suite.
// Usage:
//   node lab/packed-vs-holey-arrays/benchmark.mjs
//
// Each (experiment, operation, variant) runs in an isolated child Node process
// so TurboFan inline caches / feedback vectors stay monomorphic and heap/GC
// state does not bleed across variants.

import { execFileSync } from "node:child_process";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);

const N = 100_000;
const WARMUP_RUNS = 8;
const MEASURED_RUNS = 21;

// ---------- Array builders (controlled: identical length & values for filled variants) ----------

function makePackedSmi(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(i);
  return a;
}

function makeHoleySmiFilled(n) {
  const a = new Array(n);
  for (let i = 0; i < n; i++) a[i] = i;
  return a;
}

function makePackedDouble(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(i + 0.5);
  return a;
}

function makeHoleyDoubleFilled(n) {
  const a = new Array(n);
  for (let i = 0; i < n; i++) a[i] = i + 0.5;
  return a;
}

function makePackedElements(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push({ v: i });
  return a;
}

function makeHoleyElementsFilled(n) {
  const a = new Array(n);
  for (let i = 0; i < n; i++) a[i] = { v: i };
  return a;
}

function makeHoleySmiSparse(n) {
  const a = new Array(n);
  for (let i = 0; i < n; i++) {
    if (i % 10 !== 0) a[i] = i; // 10% actual holes
  }
  return a;
}

// Deterministic pseudo-random index table for random access tests
function makeIndices(n) {
  const idx = new Int32Array(n);
  let x = 0x12345678;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    idx[i] = (x >>> 0) % n;
  }
  return idx;
}

// ---------- Operations ----------

const OPS = {
  for_sum: {
    iters: 50,
    run(arr) {
      let s = 0;
      for (let i = 0; i < arr.length; i++) s += arr[i];
      return s;
    },
  },
  for_sum_obj: {
    iters: 30,
    run(arr) {
      let s = 0;
      for (let i = 0; i < arr.length; i++) s += arr[i].v;
      return s;
    },
  },
  for_sum_sparse: {
    iters: 50,
    run(arr) {
      let s = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i];
        if (v !== undefined) s += v;
      }
      return s;
    },
  },
  random_read: {
    iters: 30,
    run(arr, ctx) {
      const idx = ctx.indices;
      let s = 0;
      for (let i = 0; i < idx.length; i++) s += arr[idx[i]];
      return s;
    },
  },
  for_of: {
    iters: 30,
    run(arr) {
      let s = 0;
      for (const v of arr) s += v;
      return s;
    },
  },
  reduce: {
    iters: 20,
    run(arr) {
      return arr.reduce((acc, v) => acc + v, 0);
    },
  },
  map: {
    iters: 10,
    run(arr) {
      const out = arr.map((v) => v + 1);
      return out.length + out[0] + out[out.length - 1];
    },
  },
  map_obj: {
    iters: 10,
    run(arr) {
      const out = arr.map((o) => o.v + 1);
      return out.length + out[0] + out[out.length - 1];
    },
  },
  filter: {
    iters: 10,
    run(arr) {
      const out = arr.filter((v) => (v & 1) === 0);
      return out.length + out[0];
    },
  },
  slice: {
    iters: 30,
    run(arr) {
      const out = arr.slice();
      return out.length;
    },
  },
  spread: {
    iters: 20,
    run(arr) {
      const out = [...arr];
      return out.length;
    },
  },
  includes_miss: {
    iters: 50,
    run(arr) {
      return arr.includes(-1) ? 1 : 0;
    },
  },
};

const BUILDERS = {
  packed_smi: () => makePackedSmi(N),
  holey_smi_filled: () => makeHoleySmiFilled(N),
  packed_double: () => makePackedDouble(N),
  holey_double_filled: () => makeHoleyDoubleFilled(N),
  packed_elements: () => makePackedElements(N),
  holey_elements_filled: () => makeHoleyElementsFilled(N),
  holey_smi_sparse: () => makeHoleySmiSparse(N),
  holey_smi_sparse_proto_polluted: () => {
    // Invalidate V8's NoElementsProtector by installing an indexed property on Array.prototype
    Object.defineProperty(Array.prototype, N + 10, {
      value: 0,
      configurable: true,
      writable: true,
    });
    return makeHoleySmiSparse(N);
  },
};

// ---------- Stats ----------

function summarize(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const variance = sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
  const stddev = Math.sqrt(variance);
  const quantile = (q) => {
    const pos = (n - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sorted[base] + (sorted[base + 1] !== undefined ? rest * (sorted[base + 1] - sorted[base]) : 0);
  };
  return {
    n,
    medianMs: quantile(0.5),
    meanMs: mean,
    stddevMs: stddev,
    p25Ms: quantile(0.25),
    p75Ms: quantile(0.75),
    iqrMs: quantile(0.75) - quantile(0.25),
    minMs: sorted[0],
    maxMs: sorted[n - 1],
  };
}

// ---------- Worker mode (single isolated case) ----------

function runWorker(opName, variantName) {
  const op = OPS[opName];
  const build = BUILDERS[variantName];
  if (!op || !build) {
    throw new Error(`Unknown op=${opName} or variant=${variantName}`);
  }

  const arr = build();
  const ctx = { indices: makeIndices(N) };

  let sink = 0;
  for (let w = 0; w < WARMUP_RUNS; w++) {
    for (let k = 0; k < op.iters; k++) {
      sink += op.run(arr, ctx);
    }
  }

  const samples = [];
  for (let r = 0; r < MEASURED_RUNS; r++) {
    const t0 = performance.now();
    for (let k = 0; k < op.iters; k++) {
      sink += op.run(arr, ctx);
    }
    const elapsed = performance.now() - t0;
    samples.push(elapsed / op.iters); // ms per single operation over N elements
  }

  const stats = summarize(samples);
  process.stdout.write(JSON.stringify({ op: opName, variant: variantName, iters: op.iters, sink, stats, samples }));
}

// ---------- Orchestrator mode ----------

const EXPERIMENTS = [
  {
    id: "exp1_smi_filled",
    title: "Experiment 1: PACKED_SMI vs HOLEY_SMI (identical contents, 0 actual holes, N=100,000)",
    pairs: [
      ["for_sum", "packed_smi", "holey_smi_filled"],
      ["random_read", "packed_smi", "holey_smi_filled"],
      ["for_of", "packed_smi", "holey_smi_filled"],
      ["reduce", "packed_smi", "holey_smi_filled"],
      ["map", "packed_smi", "holey_smi_filled"],
      ["filter", "packed_smi", "holey_smi_filled"],
      ["slice", "packed_smi", "holey_smi_filled"],
      ["spread", "packed_smi", "holey_smi_filled"],
      ["includes_miss", "packed_smi", "holey_smi_filled"],
    ],
  },
  {
    id: "exp2_double_and_elements",
    title: "Experiment 2: DOUBLE and ELEMENTS (packed vs filled-holey, N=100,000)",
    pairs: [
      ["for_sum", "packed_double", "holey_double_filled"],
      ["map", "packed_double", "holey_double_filled"],
      ["slice", "packed_double", "holey_double_filled"],
      ["spread", "packed_double", "holey_double_filled"],
      ["for_sum_obj", "packed_elements", "holey_elements_filled"],
      ["map_obj", "packed_elements", "holey_elements_filled"],
      ["slice", "packed_elements", "holey_elements_filled"],
      ["spread", "packed_elements", "holey_elements_filled"],
    ],
  },
  {
    id: "exp3_sparse_and_protector",
    title: "Experiment 3: Verification — 10% Actual Holes + Array.prototype Protector Invalidation (N=100,000)",
    pairs: [
      ["for_sum_sparse", "packed_smi", "holey_smi_sparse"],
      ["for_sum_sparse", "holey_smi_sparse", "holey_smi_sparse_proto_polluted"],
      ["spread", "holey_smi_sparse", "holey_smi_sparse_proto_polluted"],
    ],
  },
];

function runCase(opName, variantName) {
  const out = execFileSync(process.execPath, [__filename, "--worker", opName, variantName], {
    encoding: "utf8",
  });
  return JSON.parse(out);
}

function fmt(n) {
  return n.toFixed(4);
}

function runAll() {
  const env = {
    node: process.version,
    v8: process.versions.v8,
    platform: process.platform,
    arch: process.arch,
    totalmemGB: Math.round(os.totalmem() / 1024 ** 3),
    N,
    warmupRuns: WARMUP_RUNS,
    measuredRuns: MEASURED_RUNS,
  };

  console.log("=== Environment ===");
  console.log(JSON.stringify(env, null, 2));

  const fullResults = { env, experiments: [] };

  for (const exp of EXPERIMENTS) {
    console.log(`\n=== ${exp.title} ===`);
    const rows = [];
    for (const [op, baseVar, testVar] of exp.pairs) {
      const base = runCase(op, baseVar);
      const test = runCase(op, testVar);
      const ratio = test.stats.medianMs / base.stats.medianMs;
      rows.push({
        op,
        baseline: baseVar,
        baselineMedianMs: Number(fmt(base.stats.medianMs)),
        baselineIqrMs: Number(fmt(base.stats.iqrMs)),
        variant: testVar,
        variantMedianMs: Number(fmt(test.stats.medianMs)),
        variantIqrMs: Number(fmt(test.stats.iqrMs)),
        ratio: Number(ratio.toFixed(2)),
      });
    }
    console.table(rows);
    fullResults.experiments.push({ id: exp.id, title: exp.title, rows });
  }
}

const args = process.argv.slice(2);
if (args[0] === "--worker") {
  runWorker(args[1], args[2]);
} else {
  runAll();
}
