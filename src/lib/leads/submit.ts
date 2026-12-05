"use server";

import { headers } from "next/headers";

import { editions, isEdition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { withValues, type ContactFormState } from "./form-state";
import { handleLead } from "./handle";
import { hashAddress, leadDeps } from "./store";

// The contact form's server action (spec 0016). The edition comes from a
// hidden field and is only used to pick the language, market and page; a
// value outside the edition list is refused as invalid input.

/** The first address in `x-forwarded-for` (Vercel sets it), else `x-real-ip`. */
function clientAddress(list: Headers): string | null {
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || list.get("x-real-ip")?.trim() || null;
}

export async function submitLead(
  _previous: ContactFormState,
  form: FormData,
): Promise<ContactFormState> {
  const edition = form.get("edition");
  if (!isEdition(edition)) {
    return withValues({ status: "failed", reason: "unavailable" }, form);
  }
  const now = Date.now();
  const { locale, market } = editions[edition];
  const state = await handleLead(
    form,
    {
      edition,
      locale,
      market,
      page: editionPath(edition, "/contact"),
      ipHash: hashAddress(clientAddress(await headers()), now),
      now,
    },
    leadDeps,
  );
  return withValues(state, form);
}
