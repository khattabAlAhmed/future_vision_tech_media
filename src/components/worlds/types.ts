import type { YouTubeVideoProjection } from "@/components/media/video-player";
import type { ImageProjection } from "@/sanity/lib/image";

// What the world templates render, cleaned at the read (no empty titles,
// no missing slugs), so a section never shows a half empty entry.

export interface WorldService {
  slug: string;
  title: string;
  summary: string | null;
  layer: string | null;
  glyph: string | null;
  coverImage: ImageProjection | null;
}

export interface WorldStep {
  key: string;
  title: string;
  text: string;
}

export interface WorldWork {
  slug: string;
  title: string;
  year: number | null;
  clientName: string | null;
  serviceTitles: string[];
  coverImage: ImageProjection | null;
}

export interface WorldContact {
  whatsapp: string | null | undefined;
  email: string | null | undefined;
}

export interface DoorWorld {
  process: WorldStep[];
  heroImage: ImageProjection | null;
  showreel: YouTubeVideoProjection | null;
  work: WorldWork[];
}

/** "client · year · service titles", leaving out what is missing. */
export const workCaption = (work: WorldWork): string =>
  [work.clientName, work.year ? String(work.year) : null, ...work.serviceTitles]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" · ");
