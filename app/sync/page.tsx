import type { Metadata } from "next";
import PageIntro from "@/components/PageIntro";
import { pageMetadata } from "@/lib/publication";
import SyncPanel from "./SyncPanel";

export const metadata: Metadata = {
  ...pageMetadata(
    "/sync",
    "Sync your reading",
    "Sync your bookmarks, reading progress, and streak across devices with a private link."
  ),
  robots: { index: false, follow: false },
};

export default function SyncPage() {
  return (
    <div className="mx-auto max-w-[42rem] space-y-8">
      <PageIntro title="Sync your reading" sprite="rivet">
        Start on your phone and pick up on your laptop. Your private link syncs bookmarks, progress, and streaks. Keep
        it to yourself.
      </PageIntro>
      <SyncPanel />
    </div>
  );
}
