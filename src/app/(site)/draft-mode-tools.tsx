import { draftMode } from "next/headers";
import { VisualEditing } from "next-sanity/visual-editing";

import { SanityLive } from "@/sanity/lib/live";

// Request time (reads draft mode), so it renders under <Suspense> outside any
// cached scope. Public visitors get nothing: no live connection, no editing overlay.
export async function DraftModeTools() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;

  return (
    <>
      <SanityLive includeDrafts />
      <VisualEditing />
    </>
  );
}
