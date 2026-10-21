import "server-only";

import { draftMode } from "next/headers";
import { Suspense, type ReactNode } from "react";

/**
 * Published first (spec 0010). Visitors and the prerender get `published`
 * with no Suspense, so it is never outlined. Draft mode renders `draft`
 * under Suspense; editors run JavaScript, so it streams in.
 */
export async function DraftSwap({
  published,
  draft,
}: {
  published: ReactNode;
  draft: ReactNode;
}) {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return published;
  return <Suspense fallback={null}>{draft}</Suspense>;
}
