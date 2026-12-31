import type { ReactNode } from "react";

import {
  servicePageFor,
  type ServicePageName,
} from "@/lib/services/page-names";

import { AiAgentsPage } from "./ai-agents/ai-agents-page";
import { BrandIdentityPage } from "./brand-identity/brand-identity-page";
import { CustomSystemsPage } from "./custom-systems/custom-systems-page";
import { MobileAppsPage } from "./mobile-apps/mobile-apps-page";
import { OnlineStoresPage } from "./online-stores/online-stores-page";
import { SocialMediaPage } from "./social-media/social-media-page";
import type { ServicePageProps } from "./types";
import { VideoProductionPage } from "./video-production/video-production-page";
import { WebDevelopmentPage } from "./web-development/web-development-page";

// The main service pages by name (spec 0023). Every service shares one route,
// and Next.js loads the styles and the client code that a route's server
// files import on every address of that route, shown or not. So a main page
// keeps both behind one lazy import (AC-8): its server files import no CSS
// and no client component of their own, only a small client file that calls
// `dynamic(() => import(...))`. The module it loads imports the CSS.
// `main-pages.test.ts` walks the imports and fails when one gets through.

export type MainPage = (
  props: ServicePageProps,
) => ReactNode | Promise<ReactNode>;

const mainPages: Readonly<Record<ServicePageName, MainPage>> = {
  "web-development": WebDevelopmentPage,
  "online-stores": OnlineStoresPage,
  "mobile-apps": MobileAppsPage,
  "ai-agents": AiAgentsPage,
  "custom-systems": CustomSystemsPage,
  "brand-identity": BrandIdentityPage,
  "video-production": VideoProductionPage,
  "social-media": SocialMediaPage,
};

/**
 * The main page of a service, or null for the shared page (spec 0023.9): an
 * empty or unknown name, or a page of the other side (AC-2). Pass published
 * values only.
 */
export function mainPageFor(
  name: string | null | undefined,
  side: string | null | undefined,
): MainPage | null {
  const page = servicePageFor(name, side);
  return page ? mainPages[page] : null;
}
