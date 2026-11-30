import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A preview of another date (npm run preview:…) builds into its own folder, so it can run next to `npm run dev`.
  ...(process.env.NEXT_PUBLIC_PREVIEW_NOW ? { distDir: ".next-preview" } : {}),
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  // Read at runtime by the API routes: recorded fixtures and learned marshal-sector positions.
  outputFileTracingIncludes: {
    "/api/**": ["./fixtures/openf1/**", "./data/**"],
    // The share images' font, should they ever be built on request rather than at build time.
    "/opengraph-image": ["./assets/fonts/**"],
    "/twitter-image": ["./assets/fonts/**"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      // Tailwind runs on the global stylesheet only: passing a component's CSS Module through it,
      // re-emitted as plain *.css, would turn the module into global CSS and lose its class names.
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
