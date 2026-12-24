import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import {
  editions,
  type Direction,
  type Edition,
  type Locale,
} from "@/lib/i18n/editions";
import { countryForMarket } from "@/lib/maps";

import { LandmarkCanvas } from "./landmark-canvas";
import type { WorldName } from "./pieces";
import { pictureFile, pictureUrl, wideQuery } from "./pictures";
import { placesOf } from "./world";

export interface LandmarkHeroProps {
  edition: Edition;
  locale: Locale;
  /**
   * The home page's hero: it runs up under the header, and on wide screens at
   * the `full` level scrolling goes into the eye. A preview has neither.
   */
  isHome?: boolean;
  /** What the eye opens onto; without it, the page that follows. */
  film?: ReactNode;
  className?: string;
  /** The hero text: the page's h1 and first lines, painted over the world. */
  children: ReactNode;
}

const themes = ["dark", "light"] as const;

export const worldFor = (edition: Edition): WorldName =>
  countryForMarket(editions[edition].market)?.code === "SA" ? "saudi" : "yemen";

/**
 * The landmark hero (spec 0022): a digital Yemen or Saudi Arabia around the
 * V. Everyone gets the finished picture and the text in the server HTML; only
 * the file for the visitor's theme, direction and screen shape downloads (the
 * other theme's picture is `display: none` and lazy). At `full` the same view
 * comes alive on a canvas over the picture, so nothing shifts.
 */
export function LandmarkHero({
  edition,
  locale,
  isHome = false,
  film,
  className,
  children,
}: LandmarkHeroProps) {
  const world = worldFor(edition);
  const dir: Direction = editions[edition].dir;
  const { landmarks } = dictionaryFor(locale).ui;
  const places = placesOf(world).map(({ key }) => ({
    key,
    ...landmarks.places[key],
  }));

  return (
    <div
      data-landmark-hero=""
      data-dive={isHome ? (film ? "film" : "page") : undefined}
      className={cn("landmark-hero", className)}
    >
      <div data-stage="" className="landmark-stage">
        <div className="landmark-view" dir="ltr">
          {themes.map((theme) => (
            <picture key={theme} className={`landmark-picture-${theme}`}>
              <source
                media={wideQuery}
                srcSet={pictureUrl(world, theme, dir)}
                width={pictureFile.wide.width}
                height={pictureFile.wide.height}
              />
              <img
                src={pictureUrl(world, theme, "phone")}
                width={pictureFile.phone.width}
                height={pictureFile.phone.height}
                alt={landmarks.picture(places.map(({ name }) => name))}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </picture>
          ))}
        </div>
        <div aria-hidden="true" className="landmark-veil" />
        <div className="landmark-copy">{children}</div>
        <LandmarkCanvas
          world={world}
          dir={dir}
          places={places}
          text={{
            places: landmarks.label,
            pause: landmarks.pause,
            play: landmarks.play,
          }}
          film={film}
        />
      </div>
    </div>
  );
}
