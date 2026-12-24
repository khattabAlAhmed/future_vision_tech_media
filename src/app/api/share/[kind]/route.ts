import type { NextRequest } from "next/server";

import { locales } from "@/lib/i18n/editions";
import { isShareKind } from "@/lib/seo/share-art";
import { renderShareCard } from "@/lib/seo/share-card";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The art share images (spec 0020.4, AC-Y7). Visitor input is checked against
// two fixed lists; anything else is a 404. `v` only makes the URL new, so a
// year of caching is safe. A failure is never cached.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ kind: string }> },
): Promise<Response> {
  const { kind } = await params;
  const l = request.nextUrl.searchParams.get("l");
  const locale = locales.find((known) => known === l);
  if (!isShareKind(kind) || !locale) {
    return new Response("Not found", { status: 404 });
  }

  // The brand name is managed content, and the same on both markets.
  const brand = (await getSiteSettings(locale, "ye"))?.brandShort?.trim();
  if (!brand) {
    return new Response("Share image unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  try {
    const card = await renderShareCard(kind, locale, brand);
    return new Response(card.body, {
      headers: {
        "Content-Type": card.type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error(`Drawing the ${kind} share image failed.`, error);
    return new Response("Share image unavailable", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
