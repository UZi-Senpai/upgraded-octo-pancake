import type { NextConfig } from "next";

// DevHive's frontend is a client-rendered SPA talking to the FastAPI backend,
// so the experimental cacheComponents / partial prefetching modes are left off.
const nextConfig: NextConfig = {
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
