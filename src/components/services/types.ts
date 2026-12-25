import type { WorldServicePage } from "@/components/worlds/service-parts";
import type { WorldContact } from "@/components/worlds/types";
import type { Edition, Locale } from "@/lib/i18n/editions";

/** What the service route hands to every service page, shared or main. */
export interface ServicePageProps {
  service: WorldServicePage;
  /** From the published site settings, in draft mode too. */
  contact: WorldContact;
  /** Follows the title in the page's head, so a page can show its real title. */
  brandShort: string | null;
  edition: Edition;
  locale: Locale;
}
