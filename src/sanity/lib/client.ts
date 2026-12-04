import { createClient } from "next-sanity";

import {
  apiVersion,
  dataset,
  offlineApiHost,
  projectId,
  studioUrl,
} from "@/sanity/env";

// Published content only. Drafts and stega are switched on per request by
// `sanityFetch` (live.ts), and only while draft mode is on.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: !offlineApiHost,
  // Local development without a Sanity project (scripts/offline-sanity.mjs).
  ...(offlineApiHost
    ? { apiHost: offlineApiHost, useProjectHostname: false }
    : {}),
  perspective: "published",
  stega: { enabled: false, studioUrl },
});
