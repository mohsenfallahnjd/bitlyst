"use client";

export default function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      // The selected theme still applies when storage is disabled.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="site-tool max-md:-order-1"
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="opacity-80 sm:w-[18px] sm:h-[18px]">
        <path
          className="dark:hidden"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="
							M12 8a4 4 0 1 1 0 8a4 4 0 0 1 0-8
							M12 3v2
							M12 19v2
							M3 12h2
							M19 12h2
							M5.636 5.636l1.414 1.414
							M16.95 16.95l1.414 1.414
							M5.636 18.364l1.414-1.414
							M16.95 7.05l1.414-1.414
						"
        />

        <path className="hidden dark:inline" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 1 0 21 12.79Z" fill="currentColor" />
      </svg>
    </button>
  );
}
