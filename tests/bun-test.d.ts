declare module "bun:test" {
  export function describe(label: string, fn: () => void | Promise<void>): void;
  export function it(label: string, fn: () => void | Promise<void>): void;
  export function beforeAll(fn: () => void | Promise<void>): void;
  export function afterAll(fn: () => void | Promise<void>): void;
  export const mock: {
    module: (specifier: string, factory: () => Record<string, unknown>) => void;
  };
  export interface Matchers<T> {
    toBe(expected: T): void;
    toEqual(expected: unknown): void;
    toMatchObject(expected: Record<string, unknown>): void;
    toBeNull(): void;
    toBeDefined(): void;
    toBeUndefined(): void;
    toBeGreaterThan(expected: number): void;
    toContain(expected: unknown): void;
    not: Matchers<T>;
  }
  export function expect<T>(actual: T): Matchers<T>;
}
