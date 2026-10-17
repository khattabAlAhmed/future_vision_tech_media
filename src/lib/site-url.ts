// The canonical origin. Read on first call, not at import, so a missing value
// fails where it is used. NEXT_PUBLIC_* is inlined, so read by literal name.
export function getSiteUrl(): URL {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (value === undefined || value === "") {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SITE_URL. See .env.example.",
    );
  }
  return new URL(value);
}
