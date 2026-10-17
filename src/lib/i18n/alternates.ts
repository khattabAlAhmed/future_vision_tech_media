import type { Metadata } from "next";

import { getEdition } from "./current";
import type { Market } from "./editions";
import { buildAlternates } from "./paths";

/**
 * Canonical and hreflang for the page being rendered. `path` comes from the
 * page's own segments and params (`""` for home), never from headers.
 */
export async function alternatesFor(
  path: string,
  markets?: readonly Market[],
): Promise<NonNullable<Metadata["alternates"]>> {
  const { edition } = await getEdition();
  return buildAlternates(edition, path, markets);
}
