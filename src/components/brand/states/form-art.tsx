import { ArtFrame } from "@/components/brand/art/art-frame";
import type { ArtPoint, ArtShape } from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";

import { logoEye, solidFacets, WayHome, type StateArtProps } from "./parts";

// The contact form's states (spec 0020.4, AC-Y3), one story told with the
// logo: while sending, three of its facets fill in turn and the fourth
// waits (with no motion, the first of them is filled); once sent, the four close into the whole logo; when it fails, one
// facet lies out of place in amber. On the 48 unit mark board.

const CENTER: ArtPoint = [24, 24];
const SCALE = 22;

/** Where each facet flies in from when the logo closes. */
export const sentOffsets: readonly ArtPoint[] = [
  [-7, 5],
  [-6, -6],
  [5, -7],
  [7, 5],
];

const FAILED_CENTER: ArtPoint = [21, 22.5];
const FAILED_SCALE = 19;
/** The amber facet's fall, away from the V. */
export const failedOffset: ArtPoint = [5.4, 6];

export function sendingShapes(): ArtShape[] {
  return solidFacets(CENTER, SCALE);
}

export function sentShapes(): ArtShape[] {
  return [logoEye(CENTER, SCALE, 4), ...solidFacets(CENTER, SCALE)];
}

export function failedShapes(): ArtShape[] {
  return solidFacets(FAILED_CENTER, FAILED_SCALE, [
    [0, 0],
    [0, 0],
    [0, 0],
    failedOffset,
  ]);
}

/** Beside the submit button while the form is on its way. Decorative. */
export function SendingArt({ rendering = "drawn", className }: StateArtProps) {
  return (
    <ArtFrame
      name="sending"
      layer="mark"
      rendering={rendering}
      className={className ?? "size-12"}
    >
      <ArtShapes shapes={sendingShapes()} rendering={rendering} decimals={2} />
    </ArtFrame>
  );
}

/** The confirmation's picture: it says the request was sent, so it is named. */
export function SentArt({
  rendering = "drawn",
  className,
  label,
}: StateArtProps & { label: string }) {
  return (
    <ArtFrame
      name="sent"
      layer="mark"
      rendering={rendering}
      label={label}
      className={className ?? "size-28"}
    >
      <WayHome offsets={sentOffsets.map(([x, y]): ArtPoint => [-x, -y])}>
        <ArtShapes shapes={sentShapes()} rendering={rendering} decimals={2} />
      </WayHome>
    </ArtFrame>
  );
}

/** Beside the error text when sending failed. Decorative. */
export function FailedArt({ rendering = "drawn", className }: StateArtProps) {
  return (
    <ArtFrame
      name="failed"
      layer="mark"
      rendering={rendering}
      className={className ?? "size-14"}
    >
      <WayHome offsets={[failedOffset]}>
        <ArtShapes shapes={failedShapes()} rendering={rendering} decimals={2} />
      </WayHome>
    </ArtFrame>
  );
}
