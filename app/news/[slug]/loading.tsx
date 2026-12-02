export default function NewsLoading() {
  const bar = "rounded-md bg-gray-200/70 dark:bg-gray-800/70 animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading news" className="mx-auto w-full min-w-0 max-w-[42rem]">
      <div className="pb-8 mb-10 border-b border-gray-200/70 dark:border-gray-800/60">
        <div className={`${bar} mb-6 h-3 w-28`} />
        <div className="mb-3 flex gap-2">
          <div className={`${bar} h-5 w-14 rounded-full`} />
          <div className={`${bar} h-5 w-24`} />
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
        {[100, 95, 90, 96, 65].map((w) => (
          <div key={w} className={`${bar} h-4`} style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
