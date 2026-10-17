import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Bilingual 404 for any first segment that is not an edition (spec 0003).
    globalNotFound: true,
    // Redirects match case insensitively by default; this keeps `/sa/EN` a
    // 404 like every other wrong casing (spec 0003, AC-5).
    caseSensitiveRoutes: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // `/sa/en` is a likely guess for the Saudi English edition (spec 0003, AC-5).
  async redirects() {
    return [
      { source: "/sa/en", destination: "/sa-en", permanent: true },
      {
        source: "/sa/en/:path*",
        destination: "/sa-en/:path*",
        permanent: true,
      },
    ];
  },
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
