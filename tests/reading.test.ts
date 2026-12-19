import { expect, it } from "bun:test";
import { READ_THRESHOLD, RESUME_MIN, readingPosition } from "@/lib/reader";

it("keeps manual bookmarks available after finishing a story", () => {
  expect(readingPosition({ t: 1, p: 1, b: 0.33 })).toBe(0.33);
  expect(readingPosition({ t: 1, p: 1, b: 0 })).toBe(0);
});

it("offers an automatic return only for unfinished stories", () => {
  expect(readingPosition()).toBeNull();
  expect(readingPosition({ t: 1, p: 0 })).toBeNull();
  expect(readingPosition({ t: 1, p: RESUME_MIN })).toBe(RESUME_MIN);
  expect(readingPosition({ t: 1, p: READ_THRESHOLD })).toBeNull();
});
