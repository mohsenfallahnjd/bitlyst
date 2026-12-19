"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SearchShortcut() {
  const router = useRouter();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        const search = document.querySelector<HTMLInputElement>("#article-search");
        if (search?.getClientRects().length) {
          search.select();
        } else {
          router.push("/search");
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router]);

  return null;
}
