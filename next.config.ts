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
  },
  cacheComponents: true,
  async headers() {
    return noindexHeaders;
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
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
