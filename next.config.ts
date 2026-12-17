import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App 100 % dynamique (session par cookie) : pas de cacheComponents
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
