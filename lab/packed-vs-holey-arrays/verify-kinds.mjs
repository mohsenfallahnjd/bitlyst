// Run with: node --allow-natives-syntax lab/packed-vs-holey-arrays/verify-kinds.mjs
// Verifies that each array construction produces the intended V8 elements kind
// and confirms whether any actual holes exist.

const N = 1000;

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

function countActualHoles(arr) {
  let holes = 0;
  for (let i = 0; i < arr.length; i++) {
    if (!(i in arr)) holes++;
  }
  return holes;
}

function inspect(name, arr) {
  const kind = {
    name,
    length: arr.length,
    actualHoles: countActualHoles(arr),
    hasSmiElements: %HasSmiElements(arr),
    hasDoubleElements: %HasDoubleElements(arr),
    hasObjectElements: %HasObjectElements(arr),
    hasFastPackedElements: %HasFastPackedElements(arr),
    hasHoleyElements: %HasHoleyElements(arr),
    hasDictionaryElements: %HasDictionaryElements(arr),
  };
  return kind;
}

const rows = [
  inspect("PACKED_SMI", makePackedSmi(N)),
  inspect("HOLEY_SMI (filled)", makeHoleySmiFilled(N)),
  inspect("PACKED_DOUBLE", makePackedDouble(N)),
  inspect("HOLEY_DOUBLE (filled)", makeHoleyDoubleFilled(N)),
  inspect("PACKED_ELEMENTS", makePackedElements(N)),
  inspect("HOLEY_ELEMENTS (filled)", makeHoleyElementsFilled(N)),
  inspect("HOLEY_SMI (10% holes)", makeHoleySmiSparse(N)),
];

console.table(rows);
