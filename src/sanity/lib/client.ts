import { createClient } from "next-sanity";

import { apiVersion, dataset, projectId, studioUrl } from "@/sanity/env";

// Published content only. Drafts and stega are switched on per request by
// `sanityFetch` (live.ts), and only while draft mode is on.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
  stega: { enabled: false, studioUrl },
});
