import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BoardgameTaste",
    short_name: "BoardgameTaste",
    description: "Find board games, save your collection, and log every play.",
    start_url: "/en",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#14745f",
    lang: "en",
  };
}
