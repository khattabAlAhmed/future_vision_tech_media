import Link from "next/link";
import type { CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import { PictureFiles } from "../shared/picture-files";
import type { ServicePageProps } from "../types";
import { GaragePicture } from "./garage";
import { StageLive } from "./gate";
import { garagePlaces, partPictures, phonePicture } from "./pictures";
import type { StageWords } from "./words";

const share = (value: number) => `${(value * 100).toFixed(2)}%`;

/** Where the lamp, the door and the ground are, for stage.css. */
const places = (() => {
  const { lamp, door, ground } = garagePlaces;
  return {
    "--ma-ground": ground,
    "--ma-lamp-x": share(lamp[0]),
    "--ma-lamp-y": share(lamp[1]),
    "--ma-door-x": share(door[0]),
    "--ma-door-y": share(door[1]),
    "--ma-door-w": share(door[2] - door[0]),
    "--ma-door-h": share(door[3] - door[1]),
  } as CSSProperties;
})();

/**
 * The page's first screen (spec 0023.3, AC-M1): the title, the phone with the
 * sample app, the lit service center and the switch. All of it is here as
 * text and pictures; the client part makes it work.
 */
export function Stage({
  service,
  edition,
  locale,
  contact,
  words: { path, quote, ...words },
}: ServicePageProps & { words: StageWords }) {
  const { ui } = dictionaryFor(locale);
  const trail = [
    { href: editionPath(edition, ""), name: ui.shell.home },
    {
      href: editionPath(edition, `/${service.side}`),
      name: ui.shell.door[service.side].name,
    },
  ];
  return (
    <StageLive
      locale={locale}
      words={words}
      intro={
        <>
          <nav aria-label={path} className="ma-path">
            <ol>
              {trail.map(({ href, name }) => (
                <li key={href}>
                  <Link href={href}>{name}</Link>
                </li>
              ))}
              <li>
                <Link
                  href={editionPath(edition, `/services/${service.slug}`)}
                  aria-current="page"
                >
                  {service.title}
                </Link>
              </li>
            </ol>
          </nav>
          <h1 id="service-title" className="ma-title">
            {service.title}
          </h1>
          {service.summary ? (
            <p className="ma-summary">{service.summary}</p>
          ) : null}
          <Button
            href={quoteHref(contact, edition)}
            size="lg"
            className="ma-quote"
          >
            {quote}
          </Button>
        </>
      }
      phone={<PictureFiles picture={phonePicture} alt="" when="first" />}
      parts={{
        oil: <PictureFiles picture={partPictures.oil} alt="" when="now" />,
        tire: <PictureFiles picture={partPictures.tire} alt="" when="now" />,
        battery: (
          <PictureFiles picture={partPictures.battery} alt="" when="now" />
        ),
      }}
      garage={{
        lit: (
          <>
            <GaragePicture name="dark" />
            <GaragePicture name="light" />
          </>
        ),
        off: <GaragePicture name="off" />,
        places,
      }}
    />
  );
}
