import type { MetadataRoute } from "next";

import { isIndexable } from "@/lib/seo/indexable";
import { getSiteUrl } from "@/lib/site-url";

// Spec 0006, AC-4 and AC-5. Decision: every crawler is welcome on Production,
// AI ones included (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot,
// Claude-SearchBot, PerplexityBot, Google-Extended, CCBot and the rest), so
// there is no group for any named bot. Previews and local builds disallow
// everything and list no sitemap. The art share images sit under /api/ but
// must stay open, or X, LinkedIn and Facebook show no picture (spec 0020.4).
export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/share/"],
      disallow: ["/studio", "/api/"],
    },
    sitemap: `${getSiteUrl().origin}/sitemap.xml`,
  };
}
