import { ImageResponse } from "next/og";

import { appIconSvg, svgDataUri } from "@/lib/brand/mark-svg";

// The iPhone and iPad home screen icon (spec 0020.4, AC-Y6). iOS rounds the
// corners itself, so the ground is a full square.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- drawn by satori, not a page
    <img alt="" src={svgDataUri(appIconSvg(0.74))} {...size} />,
    size,
  );
}
