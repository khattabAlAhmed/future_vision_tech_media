import type { Locale } from "@/lib/i18n/editions";

import { roomViews } from "./pictures";
import { phoneScreen } from "./screen";

/**
 * The finished picture of the room at its first colours (AC-B1), with the
 * prints in the language of the page. The screen decides which of the two
 * views loads, so a phone never downloads the wide one.
 */
export function StillRoom({
  locale,
  label,
}: {
  locale: Locale;
  /** What the picture shows, for who does not see it. */
  label: string;
}) {
  const { avif, webp } = roomViews.wide.still[locale];
  const phone = roomViews.phone.still[locale];
  return (
    <picture>
      <source
        media={phoneScreen}
        type="image/avif"
        srcSet={phone.avif.src}
        width={phone.avif.width}
        height={phone.avif.height}
      />
      <source
        media={phoneScreen}
        type="image/webp"
        srcSet={phone.webp.src}
        width={phone.webp.width}
        height={phone.webp.height}
      />
      <source type="image/avif" srcSet={avif.src} />
      <img
        src={webp.src}
        width={webp.width}
        height={webp.height}
        alt={label}
        draggable={false}
        fetchPriority="high"
      />
    </picture>
  );
}
