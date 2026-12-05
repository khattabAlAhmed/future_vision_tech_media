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
      pages: {
        home: "Home",
        built: "Built: technology services",
        seen: "Seen: media services",
        work: "Work",
        about: "About",
      },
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
    home: {
      doors: "Two doors, one studio",
      doorServices: (door) => `${door} services`,
      work: "Selected work",
      allWork: "See all our work",
      testimonials: "What clients say",
      showreel: "Showreel",
      quoteMessage: "Hello Future Vision, I'd like a quote for a project.",
    },
    about: {
      title: "About",
      description:
        "Future Vision, a tech and media studio from Yemen: our story, how we work, the team, and the commitments we put in writing.",
      since: (year) => `Since ${year}`,
      story: "Our story",
      numbers: "In numbers",
      process: "How we work",
      team: "The team",
      commitments: "Our commitments",
      commitmentsIntro: "Written promises you can hold us to.",
      quoteMessage:
        "Hello Future Vision, I read about you and I'd like a quote for a project.",
    },
    work: {
      title: "Work",
      description:
        "Case studies from Future Vision: the challenge, what we did, and the result in real numbers.",
      intro:
        "Selected projects, each with the challenge, what we did, and what changed.",
      quoteMessage:
        "Hello Future Vision, I saw your work and I'd like a quote for a project.",
      filter: {
        label: "Filter projects",
        all: "All",
        sideLabel: "Type",
        sectorLabel: "Sector",
        count: (count) =>
          `${number(count)} ${count === 1 ? "project" : "projects"}`,
        empty: "No project matches this filter yet.",
        showAll: "Show all projects",
      },
      caseStudy: {
        client: "Client",
        year: "Year",
        sectors: "Sector",
        challenge: "The challenge",
        approach: "What we did",
        result: "The result",
        metrics: "Results in numbers",
        gallery: "Gallery",
        services: "Services in this project",
        next: "Next project",
        quoteMessage: (title) =>
          `Hello Future Vision, I saw ${title} and I'd like a quote for a similar project.`,
      },
    },
    overview: {
      title: {
        built: "Built: technology services",
        seen: "Seen: media services",
      },
      description: {
        built:
          "Websites, apps, online stores, AI agents and custom systems, built to work from the first day and to keep working.",
        seen: "Brand identity, video, motion, social media and ads, made to be seen by the people who matter to you.",
      },
      count: (count) =>
        `${number(count)} ${count === 1 ? "service" : "services"}`,
      countNoun: (count) => (count === 1 ? "service" : "services"),
      servicesHeading: {
        built: "Every technology service",
        seen: "Every media service",
      },
      otherDoor: "The other half of the work",
      visit: {
        built: "Explore what we build",
        seen: "Explore what we make seen",
      },
      quoteMessage: {
        built:
          "Hello Future Vision, I'd like a quote for a technology project.",
        seen: "Hello Future Vision, I'd like a quote for a media project.",
      },
    },
    side: { built: "Tech", seen: "Media" },
    shell: {
      home: "Home",
      mainNav: "Main navigation",
      sheetNav: "Site menu",
      footerNav: "Site links",
      nav: { built: "Built", seen: "Seen", work: "Work", about: "About" },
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
