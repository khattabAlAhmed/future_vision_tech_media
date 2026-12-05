import type { CreativeWork } from "schema-dts";

import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { orgRef } from "./ids";

export interface CreativeWorkFacts {
  name: string;
  description: string;
  /** After the edition, for example `/work/clinic-portal`. */
  path: string;
  /** Absolute share or cover image URL, when there is one. */
  image?: string | null;
  year?: number | null;
  /** The linked services, by name and path. */
  services: readonly { name: string; path: string }[];
}

/**
 * One case study (spec 0006, AC-9; spec 0013, AC-4). The company is its
 * creator, by `@id` only. Never an offer, price, rating or review.
 */
export function creativeWorkNode(
  { name, description, path, image, year, services }: CreativeWorkFacts,
  edition: Edition,
  origin: string,
): CreativeWork {
  return {
    "@type": "CreativeWork",
    name,
    description,
    url: `${origin}${editionPath(edition, path)}`,
    ...(image ? { image } : {}),
    ...(year ? { dateCreated: String(year) } : {}),
    creator: orgRef(origin),
    ...(services.length
      ? {
          about: services.map((service) => ({
            "@type": "Service" as const,
            name: service.name,
            url: `${origin}${editionPath(edition, service.path)}`,
          })),
        }
      : {}),
  };
}
