import type { SchemaTypeDefinition } from "sanity";

import { client } from "./documents/client";
import { faq } from "./documents/faq";
import { redirect } from "./documents/redirect";
import { sector } from "./documents/sector";
import { service } from "./documents/service";
import { siteSettings } from "./documents/site-settings";
import { teamMember } from "./documents/team-member";
import { testimonial } from "./documents/testimonial";
import { work } from "./documents/work";
import { accessibleImage } from "./objects/accessible-image";
import { ambientVideo } from "./objects/ambient-video";
import { blockContent } from "./objects/block-content";
import { localeBlockContent } from "./objects/locale-block-content";
import { localeString } from "./objects/locale-string";
import { localeText } from "./objects/locale-text";
import { metric } from "./objects/metric";
import { seo } from "./objects/seo";
import { socialLink } from "./objects/social-link";
import { youtubeVideo } from "./objects/youtube-video";

// One file per type, all exported here.
export const schemaTypes: SchemaTypeDefinition[] = [
  // Shared objects
  localeString,
  localeText,
  blockContent,
  localeBlockContent,
  accessibleImage,
  youtubeVideo,
  ambientVideo,
  seo,
  metric,
  socialLink,
  // Documents
  siteSettings,
  service,
  sector,
  client,
  work,
  testimonial,
  teamMember,
  faq,
  redirect,
];
