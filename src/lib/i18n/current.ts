import { notFound } from "next/navigation";
import { edition as getEditionParam } from "next/root-params";

import {
  editions,
  isEdition,
  type Edition,
  type EditionInfo,
} from "./editions";

export interface CurrentEdition extends EditionInfo {
  edition: Edition;
}

/**
 * The edition of the page being rendered, from the `edition` root param.
 * Server components and server utilities only (not route handlers or
 * Server Actions). Call it outside any `<Suspense>` when the 404 status matters.
 */
export async function getEdition(): Promise<CurrentEdition> {
  const edition = await getEditionParam();
  if (!isEdition(edition)) notFound();
  return { edition, ...editions[edition] };
}
