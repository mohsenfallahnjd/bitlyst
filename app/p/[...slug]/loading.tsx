/** Skeleton shown while a not-yet-cached post renders. */
export default function PostLoading() {
  const bar = "rounded-md bg-gray-200/70 dark:bg-gray-800/70 motion-safe:animate-pulse";
  return (
    <div
      aria-busy="true"
      aria-label="Loading post"
      className="mx-auto max-w-[62rem] lg:grid lg:grid-cols-[minmax(0,42rem)_15rem] lg:justify-between lg:gap-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-[42rem] lg:mx-0">
        <div className="mb-7 sm:mb-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className={`${bar} h-3 w-24`} />
            <div className={`${bar} h-5 w-36 rounded-full`} />
          </div>
          <div className={`${bar} h-[clamp(2.05rem,3.8vw,3.15rem)] w-4/5`} />
          <div className="mt-4 space-y-3">
            <div className={`${bar} h-4 w-full sm:h-5`} />
            <div className={`${bar} h-4 w-full sm:h-5`} />
            <div className={`${bar} h-4 w-2/3 sm:h-5`} />
          </div>
          <div className="mt-6 flex items-center gap-3 border-t border-[var(--border)] pt-5">
            <div className={`${bar} size-9 shrink-0 rounded-full`} />
            <div className="min-w-0 flex-1 space-y-2">
              <div className={`${bar} h-3.5 w-32 max-w-full`} />
              <div className={`${bar} h-3 w-48 max-w-full`} />
            </div>
            <div className={`${bar} size-8 shrink-0 lg:hidden`} />
          </div>
          <div className={`${bar} mt-6 aspect-[1200/630] w-full rounded-xl sm:mt-8`} />
          <div className={`${bar} mx-auto mt-3 h-3 w-4/5`} />
        </div>

        {/* collapsible TOC below lg */}
        <div className={`${bar} lg:hidden mb-8 h-11 w-full rounded-xl`} />

        {/* body */}
        <div className="space-y-3">
          {[100, 96, 92, 98, 60].map((w) => (
            <div key={w} className={`${bar} h-4`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>

      {/* TOC rail */}
      <div className="hidden lg:block">
        <div className="sticky top-20 space-y-3">
          <div className={`${bar} mb-4 h-3 w-24`} />
          {[90, 75, 85, 70, 80, 65].map((w) => (
            <div key={w} className={`${bar} h-3`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
