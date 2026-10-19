import { getRedirects } from "@/lib/seo/redirects";

// The redirect list for the proxy, which reaches it through an internal
// fetch (spec 0006, AC-13). Public: it shows only what redirects reveal.
// Cached by the `redirect` tag and refreshed by the publish webhook.
export async function GET(): Promise<Response> {
  try {
    return Response.json({ redirects: await getRedirects() });
  } catch (error) {
    console.error("Reading the redirect list failed.", error);
    return new Response("Redirects unavailable", { status: 500 });
  }
}
