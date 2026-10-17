"use client";

// The embedded Studio, mounted at /studio (src/app/(studio)/studio/[[...tool]]).
import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { presentationTool } from "sanity/presentation";
import { structureTool } from "sanity/structure";

import { apiVersion, dataset, projectId, studioUrl } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

export default defineConfig({
  basePath: studioUrl,
  projectId,
  dataset,
  schema: { types: schemaTypes },
  // Fixed id documents: no create or duplicate action, opened in place.
  document: { singletons: ["siteSettings"] },
  plugins: [
    structureTool({ structure }),
    presentationTool({
      previewUrl: {
        initial: "/ar",
        previewMode: { enable: "/api/draft-mode/enable" },
      },
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});
