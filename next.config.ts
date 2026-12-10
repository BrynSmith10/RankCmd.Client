import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export to ./out for Azure Static Web Apps.
  // Note: cacheComponents and partialPrefetching are not supported with
  // output: 'export', and next/image's default loader needs a server.
  output: "export",
  images: {
    unoptimized: true,
  },
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
