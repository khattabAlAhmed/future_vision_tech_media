import type { NextConfig } from "next";

import { isIndexable } from "./src/lib/seo/indexable";

// Only Production can be indexed (spec 0006, AC-4). Outside it, every
// response (pages, sitemap.xml, llms.txt, images, route handlers) tells
// crawlers to stay away. VERCEL_ENV is fixed when the build runs.
const noindexHeaders = isIndexable()
  ? []
  : [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  async headers() {
    return noindexHeaders;
  },
  partialPrefetching: true,
  // The share images read their fonts with fs, by a path the tracer cannot
  // see, so the deployed function is told to carry them (spec 0020.4, AC-Y7).
  outputFileTracingIncludes: {
    "/api/share/*": ["./src/assets/fonts/*.ttf"],
  },
  // Sanity's CDN resizes every image through one loader, so nothing goes
  // through /_next/image (spec 0007, AC-1).
  images: {
    loader: "custom",
    loaderFile: "./src/sanity/lib/image-loader.ts",
    qualities: [75],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560],
    imageSizes: [64, 128, 256, 384],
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
