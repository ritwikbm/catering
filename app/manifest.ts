import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CaterHub BD — Catering Marketplace",
    short_name: "CaterHub BD",
    description: "Discover caterers, order menus, compare quotes and coordinate multi-vendor catering events in Bangladesh.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#14532d",
    orientation: "portrait",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}