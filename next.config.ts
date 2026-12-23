import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is private and different per user, so we render on each request
  // instead of using Next.js page caching.
  cacheComponents: false,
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
