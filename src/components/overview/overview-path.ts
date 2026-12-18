import type { Side } from "@/lib/nav/nav";

/** The overview paths, one per door (feature 11). */
export const overviewPath: Record<Side, string> = {
  built: "/built",
  seen: "/seen",
};
