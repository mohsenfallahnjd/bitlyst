import type { MetadataRoute } from "next";
import { description } from "@/lib/publication";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bitlyst",
    short_name: "Bitlyst",
    description,
    start_url: "/",
    display: "browser",
    background_color: "#fafbfc",
    theme_color: "#3a52ee",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
