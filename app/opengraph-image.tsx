import { OG_SIZE, renderOgImage } from "@/lib/og";
import { tagline } from "@/lib/publication";

export const alt = `Bitlyst — ${tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    title: tagline,
    tags: ["javascript", "react", "nextjs"],
    neutral: true,
  });
}
