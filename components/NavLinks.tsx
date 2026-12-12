"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Keep the sticky header to a few primary destinations; the footer lists the rest. */
const NAV = [
  { label: "Articles", href: "/posts" },
  { label: "Series", href: "/series" },
  { label: "About", href: "/about" },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`text-sm transition-colors whitespace-nowrap ${
              active
                ? "font-medium text-gray-900 dark:text-gray-50"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
