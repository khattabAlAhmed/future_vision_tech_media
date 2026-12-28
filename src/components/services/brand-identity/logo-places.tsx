import type { ReactNode } from "react";

import { LogoMark } from "@/components/brand/logo-mark";
import { pictureFile, pictureUrl } from "@/components/hero/landmarks/pictures";
import { editions, type Edition, type Locale } from "@/lib/i18n/editions";

import type { UseName } from "./logo-uses";

const themes = ["dark", "light"] as const;
const worlds = { ye: "yemen", sa: "saudi" } as const;

/**
 * The top of this site as its visitor sees it: the front picture of this
 * edition, in the visitor's theme. The other theme's never downloads.
 */
function FrontPicture({
  edition,
  locale,
}: {
  edition: Edition;
  locale: Locale;
}) {
  const world = worlds[editions[edition].market];
  return themes.map((theme) => (
    // eslint-disable-next-line @next/next/no-img-element -- a finished WebP of the right size
    <img
      key={theme}
      className="bi-front"
      data-for={theme}
      src={pictureUrl(world, theme, locale === "ar" ? "rtl" : "ltr")}
      {...pictureFile.wide}
      alt=""
      loading="lazy"
      decoding="async"
    />
  ));
}

/** Our logo where it is really used, at its real size there (AC-B8). */
export function logoPlaces(
  edition: Edition,
  locale: Locale,
  brand: string,
): Record<UseName, ReactNode> {
  const front = <FrontPicture edition={edition} locale={locale} />;
  return {
    tab: (
      <div className="bi-browser">
        <div className="bi-tabs">
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element -- the site's own tab icon */}
            <img src="/icon.svg" width={16} height={16} alt="" loading="lazy" />
            {brand}
          </span>
          <i />
          <i />
        </div>
        <div className="bi-address">
          <i />
        </div>
        {front}
      </div>
    ),
    header: (
      <div className="bi-site">
        <div className="bi-bar" data-tone="dark">
          <span>
            <LogoMark />
            <b>{brand}</b>
          </span>
          <i />
          <i />
          <i />
        </div>
        {front}
      </div>
    ),
    phone: (
      <div className="bi-home">
        <span>
          <LogoMark />
        </span>
        <b>{brand}</b>
      </div>
    ),
    front,
  };
}
