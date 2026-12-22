import { ImageResponse } from "next/og";

import { appIconSvg, svgDataUri } from "@/lib/brand/mark-svg";

// The PNG app icons (spec 0020.4, AC-Y6), named in manifest.ts. Browser tabs
// use icon.svg beside this file. Drawn once at build time.

/** Each icon's side in px, and the share of it the mark is wide. */
const icons = {
  "192": { side: 192, mark: 0.78 },
  "512": { side: 512, mark: 0.78 },
  // Launchers may cut to the central 80% circle; the mark stays inside.
  maskable: { side: 512, mark: 0.62 },
} as const;

const contentType = "image/png";

export function generateImageMetadata() {
  return Object.entries(icons).map(([id, { side }]) => ({
    id,
    contentType,
    size: { width: side, height: side },
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const key = String(await id);
  const { side, mark } = icons[key as keyof typeof icons];
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- drawn by satori, not a page
    <img
      alt=""
      src={svgDataUri(appIconSvg(mark))}
      width={side}
      height={side}
    />,
    { width: side, height: side },
  );
}
