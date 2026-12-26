import type { CSSProperties, ReactNode } from "react";

import { phonePicture } from "./pictures";

const share = (value: number) => `${(value * 100).toFixed(3)}%`;

/**
 * Where the picture and the live screen lie on the phone's solid body, which
 * is the box the page lays out. All of it follows the measured picture.
 */
const places = (() => {
  const { body, screen, radius, webp } = phonePicture;
  const width = body[2] - body[0];
  const height = body[3] - body[1];
  const glass = { width: screen[2] - screen[0], height: screen[3] - screen[1] };
  const ratio = webp.width / webp.height;
  return {
    "--ma-ratio": ((width * webp.width) / (height * webp.height)).toFixed(4),
    "--ma-metal-x": share(-body[0] / width),
    "--ma-metal-y": share(-body[1] / height),
    "--ma-metal-w": share(1 / width),
    "--ma-metal-h": share(1 / height),
    // Numbers and not shares: the line between the two systems counts with
    // them (sections.css).
    "--ma-glass-x": ((screen[0] - body[0]) / width).toFixed(5),
    "--ma-glass-w": (glass.width / width).toFixed(5),
    "--ma-glass-y": share((screen[1] - body[1]) / height),
    "--ma-glass-h": share(glass.height / height),
    "--ma-glass-round": `${share(radius / glass.width)} / ${share((radius * ratio) / glass.height)}`,
  } as CSSProperties;
})();

/** The phone, with whatever its screen shows. */
export function Phone({
  picture,
  children,
}: {
  picture: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ma-phone" style={places}>
      <div className="ma-metal">{picture}</div>
      <div className="ma-glass">{children}</div>
    </div>
  );
}
