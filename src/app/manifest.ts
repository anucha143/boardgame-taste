import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BoardgameTaste",
    short_name: "BoardgameTaste",
    description: "Play more. Remember every table.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#14745f",
    lang: "en",
  };
}
