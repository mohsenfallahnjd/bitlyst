export default function LabLoading() {
  const bar = "rounded-md bg-gray-200/70 dark:bg-gray-800/70 animate-pulse";
  return (
    <div
      aria-busy="true"
      aria-label="Loading experiment"
      className="xl:grid xl:grid-cols-[minmax(0,1fr)_12rem] xl:gap-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-[42rem] xl:mx-0">
        <div className="pb-8 mb-10 border-b border-gray-200/70 dark:border-gray-800/60">
          <div className={`${bar} mb-6 h-3 w-32`} />
          <div className="mb-4 flex gap-2">
            <div className={`${bar} h-5 w-20 rounded-full`} />
            <div className={`${bar} h-5 w-24 rounded-full`} />
            <div className={`${bar} h-5 w-20 rounded-full`} />
          </div>
          <div className="space-y-2.5">
            <div className={`${bar} h-8 sm:h-10 w-full`} />
            <div className={`${bar} h-8 sm:h-10 w-2/3`} />
          </div>
          <div className="mt-4 space-y-2">
            <div className={`${bar} h-5 w-full`} />
            <div className={`${bar} h-5 w-4/5`} />
          </div>
        </div>
        <div className="space-y-3">
          {[100, 96, 92, 98, 60].map((w) => (
            <div key={w} className={`${bar} h-4`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className="hidden xl:block">
        <div className="sticky top-24 space-y-3">
          <div className={`${bar} mb-4 h-3 w-24`} />
          {[90, 75, 85, 70, 80].map((w) => (
            <div key={w} className={`${bar} h-3`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
