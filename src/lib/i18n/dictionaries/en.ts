import type { Dictionary } from "../dictionary";
import { formatNumber } from "../format";

const number = (value: number) => formatNumber("en", value);

export const en = {
  marketSwitchLabel: "Site version",
  market: { ye: "Yemen", sa: "Saudi Arabia" },
  notFound: {
    title: "Page not found",
    body: "This page may have moved or no longer exists.",
    home: "Back to home",
    otherLanguage: "الرئيسية بالعربية",
  },
  proofLine: (n) =>
    `${number(n.projects)}+ projects · ${number(n.years)} years · ${number(n.clients)} clients`,
  seo: {
    home: "Home",
    side: { built: "Technology services", seen: "Media services" },
    llms: {
      pages: { home: "Home" },
      sections: { services: "Services", work: "Work" },
      founded: ({ name, year, city }) =>
        `${name} was founded in ${year} in ${city}, Yemen.`,
      serves: (markets) => `It serves ${markets.join(" and ")}.`,
      numbers: (n) =>
        `${number(n.projects)}+ projects delivered, ${number(n.years)} years of experience, ${number(n.clients)} clients.`,
      saudiVersion: "Saudi Arabia version",
      email: "Email",
      whatsapp: "WhatsApp",
      phone: "Phone",
      sitemap: "Sitemap",
    },
  },
  ui: {
    skipToContent: "Skip to content",
    close: "Close",
    opensInNewTab: "(opens in a new tab)",
    required: "required",
    menu: "Menu",
    theme: {
      label: "Theme",
      toLight: "Switch to the light theme",
      toDark: "Switch to the dark theme",
    },
    stats: {
      projects: "Projects",
      years: "Years of experience",
      clients: "Clients",
    },
    motion: {
      label: "Motion",
      auto: "Auto",
      light: "Light",
      full: "Full",
      autoNow: (levelName) => `Auto, ${levelName} now`,
      levelFull: "full",
      levelLight: "light",
      levelStill: "still",
      fullNote:
        "Motion will play, even though your device asks for reduced motion.",
      cursorView: "View",
      cursorPlay: "Play",
    },
    video: {
      play: (title) => `Play video: ${title}`,
      loading: "Loading the video…",
      position: (elapsed, total) => `${elapsed} of ${total}`,
      pause: "Pause",
      mute: "Mute",
      unmute: "Unmute",
      volume: "Volume",
      seek: "Video position",
      captionsOn: "Turn on captions",
      captionsOff: "Turn off captions",
      fullscreen: "Full screen",
      exitFullscreen: "Exit full screen",
      close: "Close video",
      duration: (text) => `Length ${text}`,
      unavailable: "This video can't play here right now.",
      watchOnYouTube: "Watch on YouTube",
    },
    heroClip: {
      pause: "Pause background video",
      play: "Play background video",
    },
    service: {
      relatedWork: "Selected work",
      faq: "Common questions",
      moreServices: {
        built: "More technology services",
        seen: "More media services",
      },
      translated: "Translated",
      cta: {
        heading: "Request a quote",
        text: "Tell us what you need, and we will reply with a quote made for your project.",
        whatsapp: "Message us on WhatsApp",
        email: "Send us an email",
        message: (title) => `Hello, I would like a quote for ${title}.`,
      },
    },
    side: { built: "Tech", seen: "Media" },
    shell: {
      home: "Home",
      mainNav: "Main navigation",
      sheetNav: "Site menu",
      footerNav: "Site links",
      nav: {},
      door: {
        built: { name: "Built", hint: "Tech" },
        seen: { name: "Seen", hint: "Media" },
        open: (name) => `Open the ${name} menu`,
        viewAll: (name) => `All ${name} services`,
        chip: (name) => `${name}: services`,
      },
      columns: {
        built: "Tech services",
        seen: "Media services",
        company: "Company",
        contact: "Contact",
      },
      cta: {
        label: "Request a quote",
        message:
          "Hello Future Vision, I'd like to request a quote for a project.",
      },
      contact: { email: "Email", phone: "Phone", whatsapp: "WhatsApp" },
      country: { ye: "Yemen" },
      progress: "Reading progress",
    },
  },
} satisfies Dictionary;
