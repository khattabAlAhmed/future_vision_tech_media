import type { LandmarkKey } from "@/components/hero/landmarks/pieces";

import { getEdition } from "./current";
import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import type { Locale, Market } from "./editions";

export { formatNumber } from "./format";

/** The shared numbers the proof line shows (managed content, spec 0002). */
export interface ProofNumbers {
  projects: number;
  years: number;
  clients: number;
}

// All UI text lives here, in two files checked against one shape, so a
// missing key fails `npm run typecheck`. Saudi wording comes from the CMS
// override, never from here. Language names live in editions.ts.
export interface Dictionary {
  /** Accessible name of the market switch. */
  marketSwitchLabel: string;
  market: Record<Market, string>;
  notFound: {
    title: string;
    body: string;
    home: string;
    otherLanguage: string;
  };
  proofLine: (numbers: ProofNumbers) => string;
  /** Search and AI reader wording (spec 0006). */
  seo: {
    /** First breadcrumb item, the edition home. */
    home: string;
    /** `serviceType` of a service in structured data. */
    side: { built: string; seen: string };
    /** Fixed wording in llms.txt. */
    llms: {
      /** Link labels of fixed pages, keyed by the registry's `llmsLabel`. */
      pages: {
        home: string;
        built: string;
        seen: string;
        work: string;
        about: string;
        contact: string;
        gulf: string;
      };
      /** `###` headings, keyed by the registry's `llmsSection`. */
      sections: { services: string; work: string };
      /** Under a service with a main page, one line each (spec 0023, AC-6). */
      receives: (items: readonly string[]) => string;
      costFactors: (items: readonly string[]) => string;
      founded: (facts: { name: string; year: number; city: string }) => string;
      serves: (markets: readonly string[]) => string;
      numbers: (numbers: ProofNumbers) => string;
      /** The Saudi homes, beside the page label. */
      saudiVersion: string;
      email: string;
      whatsapp: string;
      phone: string;
      sitemap: string;
    };
  };
  /**
   * Words beside the art: no picture holds any (spec 0021, AC-8). Never a
   * figure or a claim; the page text carries every fact.
   */
  art: {
    /** The Built emblem's caption list: the V's angles, in words. */
    emblem: {
      caption: string;
      facets: {
        leftOuter: string;
        leftInner: string;
        rightInner: string;
        rightOuter: string;
      };
      edges: string;
    };
    /** Names of the state art that carries meaning (spec 0020.4, AC-Y3). */
    states: { sent: string };
    /** The country map (spec 0020.3). Never says office, branch or client. */
    map: {
      label: (country: string) => string;
      /** Accessible name of the city list. */
      cities: string;
      localTime: string;
      /** Beside the city site settings name as the studio's. */
      studio: string;
    };
  };
  /** Text the design system components need (spec 0004). */
  ui: {
    skipToContent: string;
    close: string;
    /** Visually hidden after a link that opens a new tab. */
    opensInNewTab: string;
    /** Read by screen readers beside the visible `*`. */
    required: string;
    /** The error page (spec 0020.4, AC-Y1). Never names the error itself. */
    errorPage: { title: string; body: string; retry: string; home: string };
    menu: string;
    /** The theme toggle (spec 0011): its name says what a press does. */
    theme: {
      label: string;
      toLight: string;
      toDark: string;
    };
    stats: Record<keyof ProofNumbers, string>;
    /** The motion switch and pieces (spec 0005). */
    motion: {
      label: string;
      auto: string;
      light: string;
      full: string;
      /** "Auto, light now": which level Auto picked, by level name. */
      autoNow: (levelName: string) => string;
      levelFull: string;
      levelLight: string;
      levelStill: string;
      /** Under the switch when Full overrides the device's reduced motion. */
      fullNote: string;
      /** MediaCursor labels, picked by the caller. */
      cursorView: string;
      cursorPlay: string;
    };
    /** The video player (spec 0007). Times arrive already formatted. */
    video: {
      play: (title: string) => string;
      loading: string;
      /** The seek slider's spoken value. */
      position: (elapsed: string, total: string) => string;
      pause: string;
      mute: string;
      unmute: string;
      volume: string;
      seek: string;
      captionsOn: string;
      captionsOff: string;
      fullscreen: string;
      exitFullscreen: string;
      close: string;
      duration: (text: string) => string;
      unavailable: string;
      watchOnYouTube: string;
    };
    /** The hero clip toggle (spec 0007). */
    heroClip: { pause: string; play: string };
    /** The landmark hero (spec 0022). A label names the place, nothing else. */
    landmarks: {
      pause: string;
      play: string;
      /** The group of keyboard buttons, one per place. */
      label: string;
      /** The still picture in words. */
      picture: (names: readonly string[]) => string;
      places: Record<LandmarkKey, { name: string; region: string }>;
    };
    /** Fixed wording on a service page (spec 0008). Never a price. */
    service: {
      relatedWork: string;
      faq: string;
      /** The other services heading, by the service's side. */
      moreServices: { built: string; seen: string };
      /** Beside a testimonial shown in the other language. */
      translated: string;
      /** The "request a quote" block. */
      cta: {
        heading: string;
        text: string;
        whatsapp: string;
        email: string;
        /** The prefilled WhatsApp text and email subject. */
        message: (title: string) => string;
      };
    };
    /** The home page blocks (spec 0015). Never a price. */
    home: {
      doors: string;
      doorServices: (door: string) => string;
      work: string;
      allWork: string;
      testimonials: string;
      showreel: string;
      quoteMessage: string;
    };
    /** The Working with Gulf clients page (spec 0018). Never a price. */
    gulf: {
      title: string;
      description: string;
      eyebrow: string;
      topics: string;
      quoteMessage: string;
      /** The invite on the Saudi home. */
      invite: { heading: string; link: string };
    };
    /** The contact page and form (spec 0016). Never a price. */
    contact: {
      title: string;
      description: string;
      eyebrow: string;
      intro: string;
      channels: string;
      whatsapp: string;
      whatsappHint: string;
      email: string;
      emailHint: string;
      whatsappMessage: string;
      form: string;
      formIntro: string;
      fields: {
        name: string;
        email: string;
        phone: string;
        phoneHint: string;
        contactHint: string;
        company: string;
        optional: string;
        interest: string;
        message: string;
        messageHint: string;
        consent: string;
      };
      interests: { built: string; seen: string; both: string; unsure: string };
      errors: {
        name: { required: string; tooShort: string; tooLong: string };
        contact: string;
        email: string;
        phone: string;
        company: string;
        interest: string;
        message: { required: string; tooShort: string; tooLong: string };
        consent: string;
        /** Above the form when a send had invalid fields. */
        summary: string;
      };
      submit: string;
      sending: string;
      sent: {
        title: string;
        text: string;
        reference: string;
        again: string;
      };
      failed: { limit: string; unavailable: string };
      /** Hidden from people: the field only automated senders fill. */
      honeypot: string;
    };
    /** The About page (spec 0014). Never a price or a slogan. */
    about: {
      title: string;
      /** The page's description when site settings has none. */
      description: string;
      /** The eyebrow, from the founding year. */
      since: (year: number) => string;
      story: string;
      numbers: string;
      process: string;
      team: string;
      commitments: string;
      commitmentsIntro: string;
      quoteMessage: string;
    };
    /** The work listing and case studies (spec 0013). Never a price. */
    work: {
      title: string;
      /** The listing's description when site settings has none. */
      description: string;
      intro: string;
      /** The listing's prefilled quote message. */
      quoteMessage: string;
      filter: {
        /** The filter's accessible name. */
        label: string;
        all: string;
        sideLabel: string;
        sectorLabel: string;
        /** The live count, for example "3 projects". */
        count: (count: number) => string;
        empty: string;
        showAll: string;
      };
      caseStudy: {
        client: string;
        year: string;
        sectors: string;
        challenge: string;
        approach: string;
        result: string;
        metrics: string;
        gallery: string;
        services: string;
        next: string;
        /** The prefilled quote message, naming the project. */
        quoteMessage: (title: string) => string;
      };
    };
    /** The Built and Seen overview pages (feature 11). Never a price. */
    overview: {
      /** The page title, by door: names the door and what it holds. */
      title: { built: string; seen: string };
      /** The description when the door has no intro in site settings. */
      description: { built: string; seen: string };
      /** The count as read aloud, for example "10 services". */
      count: (count: number) => string;
      /** The word shown beside the large number, agreeing with it. */
      countNoun: (count: number) => string;
      /** The services list heading, by door. */
      servicesHeading: { built: string; seen: string };
      /** Above the link to the other door. */
      otherDoor: string;
      /** The other door's link text, by the other door's side. */
      visit: { built: string; seen: string };
      /** The prefilled quote message, by door. */
      quoteMessage: { built: string; seen: string };
    };
    /**
     * The fixed words of the Built and Seen worlds (spec 0019). Indexes are
     * derived from order and passed in, never stored. Never a price.
     */
    worlds: {
      layers: Record<
        "interfaces" | "logic" | "ground",
        { name: string; line: string }
      >;
      allWork: string;
      built: {
        sheet: string;
        studioLine: string;
        motto: string;
        quote: string;
        seeSystem: string;
        system: { name: string; heading: string; lead: string };
        steps: { name: string; heading: string };
        work: { name: string; heading: string };
        closing: { heading: string; text: string };
        titleBlock: {
          label: string;
          drawing: string;
          sheet: string;
          sheetValue: string;
          studio: string;
          basedIn: string;
          scale: string;
        };
        /** "Sheet S-03 · Interfaces" on a service page. */
        serviceSheet: (index: string, layer: string) => string;
        sections: {
          overview: string;
          specs: string;
          deliverables: string;
          relatedWork: string;
          faq: string;
          other: string;
        };
      };
      seen: {
        reel: string;
        playShowreel: string;
        playReel: string;
        chapters: { heading: string; lead: string };
        /** "Chapter 03". */
        chapter: (index: string) => string;
        previous: string;
        next: string;
        nowShowing: string;
        steps: string;
        closing: { heading: string; text: string };
        sections: {
          overview: string;
          stills: string;
          credits: string;
          relatedFilms: string;
          faq: string;
          other: string;
        };
      };
    };
    /** Side tags on work cards. */
    side: { built: string; seen: string };
    /** The site header, menu and footer (spec 0009). Never a price. */
    shell: {
      /** The brand link's name when site settings are missing. */
      home: string;
      mainNav: string;
      sheetNav: string;
      footerNav: string;
      /** Labels of fixed pages, keyed by the nav item's `label` (src/lib/nav/items.ts). */
      nav: Record<string, string>;
      door: {
        built: { name: string; hint: string };
        seen: { name: string; hint: string };
        /** The toggle's name once the door name is a link (AC-5). */
        open: (name: string) => string;
        viewAll: (name: string) => string;
        /** An island chip's name. */
        chip: (name: string) => string;
      };
      columns: {
        built: string;
        seen: string;
        company: string;
        contact: string;
      };
      cta: {
        label: string;
        /** The prefilled WhatsApp text: no price, figure or promise. */
        message: string;
      };
      contact: { email: string; phone: string; whatsapp: string };
      country: { ye: string };
      /** The island's progress rule (hidden, kept for tests). */
      progress: string;
    };
  };
}

const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** The dictionary for the edition being rendered (server only). */
export async function getDictionary(): Promise<Dictionary> {
  const { locale } = await getEdition();
  return dictionaryFor(locale);
}
