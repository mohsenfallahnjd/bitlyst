import type { ReactNode } from "react";
import PixelSprite, { type SpriteName } from "./PixelSprite";

export default function PageIntro({
  title,
  sprite,
  children,
}: {
  title: string;
  sprite: SpriteName;
  children: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-3 sm:gap-8">
      <div className="min-w-0">
        <h1 className="page-title">
          {title}
          <span aria-hidden className="text-[var(--accent)]">
            .
          </span>
        </h1>
        <p className="mt-2 max-w-xl text-pretty leading-relaxed text-[var(--muted)]">{children}</p>
      </div>
      <div className="sprite-field grid h-20 w-20 shrink-0 place-items-center sm:h-24 sm:w-32">
        <PixelSprite name={sprite} size={80} className="w-16 sm:w-20 h-auto" />
      </div>
    </header>
  );
}
