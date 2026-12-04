// Sanity settings shared by the site, the embedded Studio and the CLI.
// NEXT_PUBLIC_* values are inlined at build time, so each is read by its literal name.

function assertValue<T>(value: T | undefined, name: string): T {
  if (value === undefined || value === "") {
    throw new Error(`Missing environment variable: ${name}. See .env.example.`);
  }
  return value;
}

export const projectId = assertValue(
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  "NEXT_PUBLIC_SANITY_PROJECT_ID",
);

export const dataset = assertValue(
  process.env.NEXT_PUBLIC_SANITY_DATASET,
  "NEXT_PUBLIC_SANITY_DATASET",
);

export const apiVersion = assertValue(
  process.env.NEXT_PUBLIC_SANITY_API_VERSION,
  "NEXT_PUBLIC_SANITY_API_VERSION",
);

export const studioUrl = assertValue(
  process.env.NEXT_PUBLIC_SANITY_STUDIO_URL,
  "NEXT_PUBLIC_SANITY_STUDIO_URL",
);

/**
 * Local development only: the offline content server
 * (`scripts/offline-sanity.mjs`) when no Sanity project is connected. Unset
 * everywhere else, so the site talks to Sanity's own API and CDN.
 */
export const offlineApiHost: string | undefined =
  process.env.NEXT_PUBLIC_SANITY_API_HOST || undefined;
