export default function NoteLoading() {
  const bar = "rounded-md bg-gray-200/70 dark:bg-gray-800/70 animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading note" className="mx-auto w-full min-w-0 max-w-[42rem]">
      <div className="pb-6 mb-8 border-b border-gray-200/70 dark:border-gray-800/60">
        <div className={`${bar} mb-5 h-3 w-32`} />
        <div className="mb-3 flex gap-2">
          <div className={`${bar} h-5 w-14 rounded-full`} />
          <div className={`${bar} h-5 w-28`} />
        </div>
        <div className="space-y-2">
          <div className={`${bar} h-8 w-full`} />
          <div className={`${bar} h-8 w-2/3`} />
        </div>
        <div className="mt-3 space-y-2">
          <div className={`${bar} h-4 w-full`} />
          <div className={`${bar} h-4 w-4/5`} />
        </div>
      </div>
      <div className="space-y-3">
        {[100, 94, 88, 96, 62].map((w) => (
          <div key={w} className={`${bar} h-4`} style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
