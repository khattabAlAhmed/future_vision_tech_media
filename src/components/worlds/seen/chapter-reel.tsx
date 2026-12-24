import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import type { ImageProjection } from "@/sanity/lib/image";

import { ServiceGlyph } from "@/components/brand/icons/brand-icon";
import {
  hasScene,
  ServiceScene,
} from "@/components/brand/scenes/service-scene";
import { Letterbox } from "./letterbox";

export interface ReelFrame {
  key: string;
  image: ImageProjection | null;
  /** "Chapter 01", in the Seen label face. */
  label?: string;
  title?: string;
  href?: string;
  summary?: string | null;
  /** The service glyph beside the chapter label; none falls back to the Seen mark. */
  glyph?: string | null;
}

/**
 * A horizontal reel of letterboxed 16:9 frames (spec 0019.1, AC-D8,
 * AC-D15): native scroll with snap, starting at the inline start, the next
 * frame peeking as a cue. Each title is a link in tab order; the browser
 * scrolls a focused one into view. Frames without a title are stills.
 */
export function ChapterReel({
  id,
  frames,
  label,
}: {
  id: string;
  frames: readonly ReelFrame[];
  label: string;
}) {
  if (frames.length === 0) return null;
  return (
    <ol
      id={id}
      aria-label={label}
      // A reel of stills holds no links, so the reel itself takes focus and
      // the arrow keys scroll it (WCAG 2.1.1).
      tabIndex={frames.some((frame) => frame.href) ? undefined : 0}
      className="chapter-reel"
    >
      {frames.map((frame) => (
        <li key={frame.key} className="flex flex-col gap-4">
          {frame.image?.image?.asset ? (
            <Letterbox ratio="16/9">
              <SanityImage
                image={frame.image}
                ratio="16/9"
                sizes="(min-width: 48rem) 27.5rem, 80vw"
                alt={frame.title ? "" : undefined}
              />
            </Letterbox>
          ) : hasScene(frame.glyph) ? (
            // A chapter with no image shows its scene, whole, in the middle
            // of the same 16:9 frame (spec 0021.1, AC-R6, AC-R7).
            <Letterbox ratio="16/9">
              <div className="flex size-full items-center justify-center bg-surface">
                <ServiceScene
                  glyph={frame.glyph}
                  sizes="(min-width: 48rem) 21rem, 60vw"
                  className="aspect-[4/3] h-full"
                />
              </div>
            </Letterbox>
          ) : null}
          {frame.label ? (
            <p className="flex items-center gap-3 text-caption font-semibold text-highlight tabular-nums">
              {frame.label}
              <ServiceGlyph glyph={frame.glyph} side="seen" size="sm" />
            </p>
          ) : null}
          {frame.title && frame.href ? (
            <h3 className="text-heading-4 font-semibold text-ink">
              <Link
                href={frame.href}
                className="underline-offset-4 hover:underline"
              >
                {frame.title}
              </Link>
            </h3>
          ) : null}
          {frame.summary ? (
            <p className="text-small text-ink-muted">{frame.summary}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
