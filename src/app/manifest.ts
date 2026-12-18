import type { MetadataRoute } from "next";
import { TOKENS } from "@/lib/tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Word Has It",
    short_name: "Word Has It",
    description: "Collect stories from friends and family and turn them into a wedding speech that sounds like you.",
    start_url: "/projects",
    display: "standalone",
    background_color: TOKENS.paper,
    theme_color: TOKENS.cobalt,
    icons: [{ src: "/apple-icon", sizes: "180x180", type: "image/png" }, { src: "/icon", sizes: "64x64", type: "image/png" }],
  };
}
