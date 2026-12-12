# Engineering Lab Investigation: Packed vs. Holey Arrays in V8

**Status:** Experimental investigation (pre-publication report — not the final MDX article)  
**Date:** December 12, 2026  
**Related existing Bitlyst article:** `docs/v8-packed-vs-holey-arrays.mdx` (`/p/v8-packed-vs-holey-arrays`)

---

## 1. Research Question & Hypothesis

**Research question:**  
On a modern V8 engine (V8 12.4 / Node.js 22), do `HOLEY_*` array elements kinds produce measurable performance regressions compared to `PACKED_*` arrays when the arrays contain the exact same elements (zero actual holes), across common JavaScript operations?

**Initial hypothesis:**  
- **H1 (Filled holey arrays):** Because V8 must guard against `the_hole` sentinel values on `HOLEY_*` arrays, operations that cannot assume dense storage — particularly `[...arr]` (which must convert holes to `undefined`) and indexed element loads — will be measurably slower on `HOLEY_*` than `PACKED_*`, even when every slot is filled.
- **H2 (Protector-guarded fast paths):** Because V8 maintains `NoElementsProtector` (guaranteeing `Array.prototype` and `Object.prototype` have no indexed properties), sequential loops and built-ins on `HOLEY_*` arrays may show a smaller gap than commonly claimed — until the protector is invalidated.

---

## 2. Environment Details

Recorded directly from the test machine during benchmark execution:

| Property | Value |
| :--- | :--- |
| **Node.js** | `v22.18.0` |
| **V8** | `12.4.254.21-node.27` |
| **OS / Kernel** | macOS (`darwin`), Darwin Kernel `27.2.0` (`RELEASE_ARM64_T6030`) |
| **Architecture** | `arm64` (Apple Silicon, T6030 / M3 Pro) |
| **Memory** | 18 GB RAM |
| **Array size (`N`)** | `100,000` elements |
| **Warm-up / Measured runs** | `8` warm-up batches, `21` measured batches per case |

---

## 3. Experimental Design

### Controlled Variable Isolation
A common flaw in array benchmarks is comparing arrays that differ in length, element types, or actual sparsity. Here:
1. **Elements-kind verification:** `lab/packed-vs-holey-arrays/verify-kinds.mjs` runs under `node --allow-natives-syntax` to confirm that every constructor produces the exact intended V8 elements kind (`PACKED_SMI`, `HOLEY_SMI`, `PACKED_DOUBLE`, `HOLEY_DOUBLE`, `PACKED_ELEMENTS`, `HOLEY_ELEMENTS`) and **0 actual holes** in all filled variants.
2. **Process isolation:** `lab/packed-vs-holey-arrays/benchmark.mjs` executes each `(operation, variant)` in a **fresh child Node process**. This prevents TurboFan call-site feedback from becoming polymorphic across packed and holey inputs and isolates heap/GC state.
3. **Dead-code elimination guard:** Every iteration accumulates a numeric `sink` checksum printed at the end of the worker run.
4. **Statistical summary:** Each case records 21 batch timings (normalized to ms per single operation over `N = 100,000` elements) and reports **median** and **IQR (`p75 - p25`)** to resist GC outliers.

### Experiments Run
- **Experiment 1 (Core SMI):** `PACKED_SMI` (`[]` + `push`) vs. `HOLEY_SMI` (`new Array(N)` filled `0..N-1`, 0 holes) across 9 operations: `for` loop sum, random indexed read, `for..of`, `reduce`, `map`, `filter`, `slice`, spread (`[...arr]`), and `includes(-1)` (worst-case miss).
- **Experiment 2 (DOUBLE & ELEMENTS):** `PACKED_DOUBLE` vs. `HOLEY_DOUBLE` and `PACKED_ELEMENTS` vs. `HOLEY_ELEMENTS` (all filled, 0 holes) across `for` sum, `map`, `slice`, and spread.
- **Experiment 3 (Verification — Actual Holes & `NoElementsProtector`):** Compares `PACKED_SMI` vs. `HOLEY_SMI` with **10% actual holes**, and then invalidates V8's `NoElementsProtector` via `Object.defineProperty(Array.prototype, N + 10, { value: 0, configurable: true, writable: true })` to verify the mechanism behind V8's fast hole checks.

---

## 4. Benchmark Source Code & Reproduction

All code is self-contained with zero external dependencies:

- `lab/packed-vs-holey-arrays/verify-kinds.mjs` — elements-kind & hole-count verification
- `lab/packed-vs-holey-arrays/benchmark.mjs` — isolated-process benchmark runner

### How to Reproduce

```bash
# 1. Verify V8 elements kinds and actual hole counts
node --allow-natives-syntax lab/packed-vs-holey-arrays/verify-kinds.mjs

# 2. Run the full benchmark suite (~10s)
node lab/packed-vs-holey-arrays/benchmark.mjs
```

---

## 5. Results

### 5.1 Elements Kind Verification (`verify-kinds.mjs`)

| Variant | Length | Actual Holes | `hasSmi` | `hasDouble` | `hasObject` | `hasFastPacked` | `hasHoley` | `hasDictionary` |
| :--- | ---: | ---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `PACKED_SMI` | 1000 | 0 | `true` | `false` | `false` | `true` | `false` | `false` |
| `HOLEY_SMI (filled)` | 1000 | 0 | `true` | `false` | `false` | `false` | `true` | `false` |
| `PACKED_DOUBLE` | 1000 | 0 | `false` | `true` | `false` | `true` | `false` | `false` |
| `HOLEY_DOUBLE (filled)` | 1000 | 0 | `false` | `true` | `false` | `false` | `true` | `false` |
| `PACKED_ELEMENTS` | 1000 | 0 | `false` | `false` | `true` | `true` | `false` | `false` |
| `HOLEY_ELEMENTS (filled)` | 1000 | 0 | `false` | `false` | `true` | `false` | `true` | `false` |
| `HOLEY_SMI (10% holes)` | 1000 | 100 | `true` | `false` | `false` | `false` | `true` | `false` |

All filled holey arrays are confirmed to have **0 actual holes** while retaining `hasHoleyElements === true`.

### 5.2 Experiment 1 — `PACKED_SMI` vs. `HOLEY_SMI` (Filled, 0 Holes, `N = 100,000`)

| Operation | `PACKED_SMI` Median (ms) | `PACKED_SMI` IQR (ms) | `HOLEY_SMI` Median (ms) | `HOLEY_SMI` IQR (ms) | Ratio (`HOLEY / PACKED`) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `for_sum` | 0.0713 | 0.0020 | 0.0680 | 0.0124 | **0.95×** |
| `random_read` | 0.0777 | 0.0021 | 0.1130 | 0.0174 | **1.45×** |
| `for_of` | 0.5312 | 0.0101 | 0.5253 | 0.0036 | **0.99×** |
| `reduce` | 0.6768 | 0.0111 | 0.6818 | 0.0070 | **1.01×** |
| `map` | 0.6017 | 0.0229 | 0.6002 | 0.0114 | **1.00×** |
| `filter` | 0.6946 | 0.0456 | 0.7183 | 0.0201 | **1.03×** |
| `slice` | 0.0810 | 0.0057 | 0.0810 | 0.0051 | **1.00×** |
| `spread` (`[...arr]`) | 0.0798 | 0.0065 | 0.1682 | 0.0475 | **2.11×** |
| `includes_miss` | 0.0142 | 0.0013 | 0.0147 | 0.0007 | **1.04×** |

### 5.3 Experiment 2 — `DOUBLE` and `ELEMENTS` (Filled, 0 Holes, `N = 100,000`)

| Operation | Baseline | Baseline Median (ms) | Variant | Variant Median (ms) | Ratio |
| :--- | :--- | ---: | :--- | ---: | ---: |
| `for_sum` | `packed_double` | 0.0640 | `holey_double_filled` | 0.0602 | **0.94×** |
| `map` | `packed_double` | 1.0580 | `holey_double_filled` | 1.0809 | **1.02×** |
| `slice` | `packed_double` | 0.0894 | `holey_double_filled` | 0.0888 | **0.99×** |
| `spread` | `packed_double` | 0.0809 | `holey_double_filled` | 0.1289 | **1.59×** |
| `for_sum_obj` | `packed_elements` | 0.0865 | `holey_elements_filled` | 0.1003 | **1.16×** |
| `map_obj` | `packed_elements` | 0.6159 | `holey_elements_filled` | 0.5984 | **0.97×** |
| `slice` | `packed_elements` | 0.0887 | `holey_elements_filled` | 0.0894 | **1.01×** |
| `spread` | `packed_elements` | 0.0897 | `holey_elements_filled` | 0.1621 | **1.81×** |

### 5.4 Experiment 3 — Verification: 10% Actual Holes & `NoElementsProtector` Invalidation

| Operation | Baseline | Baseline Median (ms) | Variant | Variant Median (ms) | Ratio |
| :--- | :--- | ---: | :--- | ---: | ---: |
| `for_sum_sparse` | `packed_smi` | 0.0711 | `holey_smi_sparse` (10% holes) | 0.0675 | **0.95×** |
| `for_sum_sparse` | `holey_smi_sparse` | 0.0674 | `holey_smi_sparse_proto_polluted` | 0.7078 | **10.51×** |
| `spread` | `holey_smi_sparse` | 0.1491 | `holey_smi_sparse_proto_polluted` | 1.9193 | **12.88×** |

---

## 6. Technical Explanation

1. **Holey arrays are NOT universally slower.** Across 7 of 9 SMI operations (`for_sum`, `for_of`, `reduce`, `map`, `filter`, `slice`, `includes_miss`), `HOLEY_SMI` performed within ±5% of `PACKED_SMI` — indistinguishable from noise. The same held for `HOLEY_DOUBLE` and `HOLEY_ELEMENTS` on `map` and `slice`.
2. **Why `slice()` is `1.00×` while `[...arr]` is `1.59×–2.11×` slower:**  
   - Per the ECMAScript spec, `Array.prototype.slice()` **preserves holes** in the resulting array. V8 can copy the backing store directly (`CloneFastJSArray`) for both packed and holey arrays.  
   - Spread (`[...arr]`) iterates the array and **must produce a dense array with `undefined` where holes were**. For `PACKED_*`, V8 can still bulk-copy the backing store. For `HOLEY_*`, V8 must take the hole-filling clone path (`CloneFastJSArrayFillingHoles`) and check every slot for `the_hole`, even when zero slots are actually empty.
3. **Why `for_sum` and `for_sum_sparse` stay fast until `Array.prototype` is touched:**  
   - V8 maintains an internal **protector cell** (`NoElementsProtector`) that tracks whether any indexed properties exist on `Array.prototype` or `Object.prototype`. While intact, TurboFan compiles a hole check as a cheap inline comparison against `the_hole` (returning `undefined` without a prototype-chain walk) and predicts the branch cleanly on dense data.  
   - Invalidating `NoElementsProtector` (Experiment 3) forces V8 off the fast path and onto prototype-chain lookups, producing the **10.51×** (`for_sum_sparse`) and **12.88×** (`spread`) slowdowns.
4. **Why `random_read` showed `1.45×`:**  
   - Under unpredictable memory access patterns, the extra hole-check / deopt-guard work on `HOLEY_SMI` loads is not hidden by sequential prefetching and loop-level optimizations the way it is in `for_sum`.

---

## 7. Limitations & Threats to Validity

- **Single engine & hardware:** Measured on V8 `12.4.254.21-node.27` (Node 22) on Apple Silicon (`arm64`). Ratios will differ on x86-64, SpiderMonkey, JavaScriptCore, and newer V8 releases.
- **Monomorphic isolation:** Each worker ran one variant in isolation. Real applications often pass mixed `PACKED` and `HOLEY` arrays through the same function, making call sites polymorphic — a separate effect not isolated here.
- **Microbenchmark scale:** All operations ran over `100,000` elements in tight loops; absolute differences were **0.03–0.09 ms** per 100k elements. In typical web apps doing DOM work, I/O, or JSON parsing, this difference is negligible unless it sits in a hot loop.
- **Cache residency:** A 100,000-element SMI array (~400–800 KB) fits largely in L2/SLC cache on Apple Silicon; larger arrays (e.g., `10,000,000` elements) become memory-bandwidth bound, which can narrow compute-bound ratios further.

---

## 8. Authoritative Sources

- Mathias Bynens (V8 team), **Elements kinds in V8** — https://v8.dev/blog/elements-kinds
- V8 source (`src/objects/elements-kind.h`, `src/execution/protectors.h`, `CloneFastJSArrayFillingHoles` in `src/builtins/`) — https://chromium.googlesource.com/v8/v8/
- ECMAScript Specification — `Array.prototype.slice` (preserves holes) vs. Array Spread / `ArrayIterator` (yields `undefined` for holes) — https://tc39.es/ecma262/

---

## 9. Recommendation: Ready for Engineering Lab #1?

**Yes — strong candidate for Bitlyst's first Engineering Lab publication (`docs/lab/packed-vs-holey-arrays.mdx`), with one clear editorial angle:**

- **Why it works:** It directly challenges the oversimplified folklore ("never use `new Array(n)`, holey arrays are always slower") with reproducible V8 12.4 data, explains the concrete spec-driven contrast between `slice()` (`1.00×`) and `[...arr]` (`2.11×`), and proves the role of `NoElementsProtector` (`10.5×–12.9×` cliff).
- **Relationship to existing content:** It complements — rather than duplicates — `docs/v8-packed-vs-holey-arrays.mdx` (`/p/v8-packed-vs-holey-arrays`), which can be linked via `relatedPosts: ["v8-packed-vs-holey-arrays", "v8-compiler-tiers", "v8-hidden-classes-inline-cache"]`.
- **Optional follow-up before publishing:** Adding one extra experiment testing **polymorphic call sites** (one function receiving both `PACKED_SMI` and `HOLEY_SMI`) would make the Lab study even more complete if desired, though the current 3 experiments already support a clear, defensible conclusion.
