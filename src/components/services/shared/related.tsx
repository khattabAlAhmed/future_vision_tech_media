import Link from "next/link";
import type { ReactNode } from "react";

import { RenderedArt } from "@/components/brand/art/rendered-art";
import { SanityImage } from "@/components/media/sanity-image";
import {
  workCaption,
  type WorldService,
  type WorldWork,
} from "@/components/worlds/types";
import { isServiceGlyph } from "@/lib/brand/glyph-names";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";

import { AnswerSection } from "./answer-section";
import type { SectionGround } from "./answers-order";
import type { OthersWords, WorkWords } from "./words";

/** Four in a row, two on a phone. */
const cardSizes = "(min-width: 88rem) 20rem, (min-width: 56.25rem) 23vw, 46vw";

function Card({
  href,
  picture,
  title,
  caption,
}: {
  href: string;
  picture: ReactNode;
  title: string;
  caption?: string;
}) {
  return (
    <li>
      <Link href={href} className="wa-card">
        <div className="wa-card-picture">{picture}</div>
        <p className="wa-card-title">{title}</p>
        {caption ? <p className="wa-card-caption">{caption}</p> : null}
      </Link>
    </li>
  );
}

/** Published work done with this service. */
export function RelatedWork({
  work,
  edition,
  ground,
  words,
}: {
  work: readonly WorldWork[];
  edition: Edition;
  ground: SectionGround;
  words: WorkWords;
}) {
  return (
    <AnswerSection labelledBy="web-work" ground={ground}>
      <h2 id="web-work" className="web-h2-small wa-title-small">
        {words.title}
      </h2>
      <ul className="wa-cards wa-cards-work">
        {work.map((item) => (
          <Card
            key={item.slug}
            href={editionPath(edition, `/work/${item.slug}`)}
            picture={
              <SanityImage
                image={item.coverImage}
                ratio="4/3"
                sizes="(min-width: 88rem) 27rem, (min-width: 56.25rem) 31vw, 92vw"
                alt=""
              />
            }
            title={item.title}
            caption={workCaption(item)}
          />
        ))}
      </ul>
    </AnswerSection>
  );
}

/** Other services of this side, each with the picture the site draws for it. */
export function OtherServices({
  services,
  side,
  edition,
  ground,
  words,
}: {
  services: readonly WorldService[];
  side: Side;
  edition: Edition;
  ground: SectionGround;
  words: OthersWords;
}) {
  return (
    <AnswerSection labelledBy="web-others" ground={ground}>
      <h2 id="web-others" className="web-h2-small wa-title-small">
        {words.title}
      </h2>
      <ul className="wa-cards">
        {services.map(({ slug, title, glyph }) => (
          <Card
            key={slug}
            href={editionPath(edition, `/services/${slug}`)}
            picture={
              <RenderedArt
                piece={isServiceGlyph(glyph) ? glyph : `${side}-emblem`}
                sizes={cardSizes}
              />
            }
            title={title}
          />
        ))}
      </ul>
    </AnswerSection>
  );
}
