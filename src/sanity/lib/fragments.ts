// Shared GROQ pieces, interpolated into the `defineQuery` templates in
// queries.ts. They must stay plain string constants (no functions), so TypeGen
// can still read every query. Every page reads content through these: no page
// writes its own language, market or visibility rule.
//
// Language is picked inline, by convention, and only in this spelling:
// `"title": select($locale == "ar" => title.ar, title.en)`. TypeGen types it
// as the plain field (`string | null`); the bracket form would be typed as an
// array. ESLint (eslint.config.mjs) rejects the bracket form and an "en" arm.

/** The one site settings document. */
export const siteSettingsDoc = `*[_type == "siteSettings" && _id == "siteSettings"][0]`;
