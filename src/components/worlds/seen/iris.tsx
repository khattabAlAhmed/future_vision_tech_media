import { vEye } from "@/components/hero/v3d/geometry";
import { SanityImage } from "@/components/media/sanity-image";
import { cn } from "@/lib/cn";
import type { ImageProjection } from "@/sanity/lib/image";

/**
 * The screening room's iris (spec 0019.1, AC-D6, AC-D7): a still (or the
 * logo's eye drawn large when there is none), a dark layer with a round
 * opening on the inline end side, a ring on its edge and a dotted accent
 * ring just outside it, and a film grain at full only. Decorative and
 * server rendered; it fills its positioned parent. With `open`, the opening
 * grows at the full level only (globals.css `.iris`).
 */
export function Iris({
  image,
  open = false,
  small = false,
  lcp = false,
  sizes = "100vw",
}: {
  image?: ImageProjection | null;
  open?: boolean;
  small?: boolean;
  lcp?: boolean;
  sizes?: string;
}) {
  const pupilRatio = vEye.pupil.r / vEye.ring.r;
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {image?.image?.asset ? (
        <SanityImage
          image={image}
          ratio="16/9"
          sizes={sizes}
          lcp={lcp}
          alt=""
          className="object-cover"
        />
      ) : null}
      <div
        data-open={open ? "load" : undefined}
        className={cn("iris", small && "iris-sm")}
      >
        {image?.image?.asset ? null : (
          <svg
            viewBox="-1 -1 2 2"
            className="iris-ring border-0!"
            focusable="false"
          >
            <circle
              r="0.96"
              fill="none"
              stroke="var(--iris-ring)"
              strokeWidth="0.06"
            />
            <circle r={pupilRatio} fill="var(--drawing-face)" />
          </svg>
        )}
        <span className="iris-ring" />
        <span className="iris-dots" />
        <span className="iris-grain" />
      </div>
    </div>
  );
}
