import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HelpMeWrap",
    short_name: "HelpMeWrap",
    description: "Photograph a gift and get an easy 3D guide to wrap it.",
    start_url: "/",
    display: "standalone",
    background_color: "#eef3ec",
    theme_color: "#eef3ec",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
