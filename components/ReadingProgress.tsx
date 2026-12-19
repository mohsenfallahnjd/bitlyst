export default function ReadingProgress({ progress }: { progress: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-amber-700 dark:bg-amber-400"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}
