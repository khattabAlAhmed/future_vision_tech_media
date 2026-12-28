// Where our own logo is used, from the smallest (spec 0023.6, AC-B8).

export const useNames = ["tab", "header", "phone", "front"] as const;
export type UseName = (typeof useNames)[number];

/** How wide the logo is there, in pixels. */
export const useSizes: Readonly<Record<UseName, number>> = {
  tab: 16,
  header: 36,
  phone: 180,
  front: 640,
};

/** The one that is shown first. */
export const firstUse: UseName = "header";
