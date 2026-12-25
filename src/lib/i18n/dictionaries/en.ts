import type { Dictionary } from "../dictionary";
import { formatList, formatNumber } from "../format";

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
        contact: "Contact",
        gulf: "Working with Gulf clients",
      },
      sections: { services: "Services", work: "Work" },
      receives: (items) => `What the client receives: ${items.join("; ")}.`,
      costFactors: (items) => `What affects the cost: ${items.join("; ")}.`,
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
  art: {
    emblem: {
      caption: "The angles of the V in our logo",
      facets: {
        leftOuter: "Left outer facet",
        leftInner: "Left inner facet",
        rightInner: "Right inner facet",
        rightOuter: "Right outer facet",
      },
      edges: "Edge angles from the horizontal",
    },
    states: { sent: "Request sent" },
    map: {
      label: (country) => `Map of ${country} and its main cities`,
      cities: "Main cities",
      localTime: "Local time",
      studio: "Our studio",
    },
  },
  ui: {
    skipToContent: "Skip to content",
    close: "Close",
    opensInNewTab: "(opens in a new tab)",
    required: "required",
    errorPage: {
      title: "Something broke on our side",
      body: "This page could not be shown. Try again, and if it breaks again, come back in a little while.",
      retry: "Try again",
      home: "Back to home",
    },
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
    landmarks: {
      pause: "Pause the scene",
      play: "Play the scene",
      label: "Places in the scene",
      picture: (names) =>
        `The Future Vision logo over a digital landscape with ${formatList("en", names)}`,
      places: {
        sanaa: { name: "Old Sana'a", region: "Sana'a" },
        shibam: { name: "Mud towers of Shibam", region: "Hadhramaut" },
        hajar: { name: "Dar al-Hajar", region: "Wadi Dhahr" },
        marib: { name: "Throne of Bilqis", region: "Marib" },
        aden: { name: "Sira Fortress", region: "Aden" },
        socotra: { name: "Dragon blood trees", region: "Socotra" },
        riyadh: { name: "Riyadh", region: "Riyadh Region" },
        asir: { name: "Rijal Almaa", region: "Asir" },
        alula: { name: "Hegra", region: "AlUla" },
        diriyah: { name: "At-Turaif", region: "Diriyah" },
        jeddah: { name: "Historic Jeddah", region: "Jeddah" },
        ahsa: { name: "Al-Ahsa palms", region: "Al-Ahsa" },
      },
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
    gulf: {
      title: "Working with Gulf clients",
      description:
        "How Future Vision works with companies in Saudi Arabia and the Gulf: the agreement, payment in stages, meeting hours, reply time and remote work.",
      eyebrow: "For Gulf clients",
      topics: "What to expect",
      quoteMessage:
        "Hello Future Vision, I'm in the Gulf and I'd like a quote for a project.",
      invite: {
        heading: "Working with us from the Gulf",
        link: "How we work with Gulf clients",
      },
    },
    contact: {
      title: "Contact",
      description:
        "Talk to Future Vision about a tech or media project: WhatsApp, email, or a short form. We reply with a quote made for your project.",
      eyebrow: "Request a quote",
      intro:
        "Tell us what you are building or what you want people to see. A person from the team reads every request and replies.",
      channels: "Talk to us directly",
      whatsapp: "WhatsApp",
      whatsappHint: "The fastest way to reach us.",
      email: "Email",
      emailHint: "For details, files and longer briefs.",
      whatsappMessage: "Hello Future Vision, I'd like to talk about a project.",
      form: "Or send a request",
      formIntro: "Fields marked with * are required.",
      fields: {
        name: "Your name",
        email: "Email",
        phone: "Phone or WhatsApp",
        phoneHint: "With the country code, for example +967 or +966.",
        contactHint: "Give an email or a phone number, or both.",
        company: "Company or organization",
        optional: "optional",
        interest: "What do you need?",
        message: "Tell us about the project",
        messageHint: "What it is, who it is for, and when you need it.",
        consent:
          "I agree that Future Vision contacts me about this request. We use these details for this request only.",
      },
      interests: {
        built: "Tech",
        seen: "Media",
        both: "Tech and media",
        unsure: "Not sure yet",
      },
      errors: {
        name: {
          required: "Enter your name.",
          tooShort: "Enter at least 2 characters.",
          tooLong: "Keep your name under 80 characters.",
        },
        contact: "Enter an email or a phone number so we can reply.",
        email: "Enter an email like name@example.com.",
        phone: "Enter a phone number with its country code, 8 to 15 digits.",
        company: "Keep the name under 120 characters.",
        interest: "Choose what you need.",
        message: {
          required: "Tell us a little about the project.",
          tooShort:
            "Write at least 20 characters so we understand the project.",
          tooLong: "Keep the message under 2000 characters.",
        },
        consent: "Agree to be contacted so we can reply.",
        summary:
          "Some fields need your attention. Check the messages below each one.",
      },
      submit: "Send request",
      sending: "Sending…",
      sent: {
        title: "Thank you, your request is with us.",
        text: "A person from the team will reply soon, by email or WhatsApp.",
        reference: "Your reference",
        again: "Send another request",
      },
      failed: {
        limit:
          "We received several requests from this connection in the last hour. Please reach us on WhatsApp or by email instead.",
        unavailable:
          "Your request could not be sent right now. Please reach us on WhatsApp or by email instead; nothing you wrote was lost.",
      },
      honeypot: "Leave this field empty",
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
    worlds: {
      layers: {
        interfaces: { name: "Interfaces", line: "What people use" },
        logic: { name: "Logic", line: "What makes it work" },
        ground: { name: "Ground", line: "What it runs on" },
      },
      allWork: "All work",
      built: {
        sheet: "Sheet 01 / 02 · Built",
        studioLine: "A technology studio",
        motto: "Built to work",
        quote: "Request a quote",
        seeSystem: "See the system",
        system: {
          name: "The system",
          heading: "Three layers, one system",
          lead: "Every service sits in one layer: what people use, what makes it work, and what it runs on.",
        },
        steps: { name: "Process", heading: "How we build" },
        work: { name: "Plates", heading: "Selected work" },
        closing: {
          heading: "Have something to build?",
          text: "Tell us what it must do, and we will reply with a quote made for your project.",
        },
        titleBlock: {
          label: "Drawing details",
          drawing: "Drawing",
          sheet: "Sheet",
          sheetValue: "01 / 02",
          studio: "Studio",
          basedIn: "Based in",
          scale: "Scale",
        },
        serviceSheet: (index, layer) => `Sheet ${index} · ${layer}`,
        sections: {
          overview: "Overview",
          specs: "Spec sheet",
          deliverables: "Deliverables",
          relatedWork: "Related work",
          faq: "Common questions",
          other: "Other services",
        },
      },
      seen: {
        reel: "Reel 02 · Seen",
        playShowreel: "Play the showreel",
        playReel: "Play the reel",
        chapters: {
          heading: "Chapters",
          lead: "Every media service, one chapter at a time.",
        },
        chapter: (index) => `Chapter ${index}`,
        previous: "Previous chapter",
        next: "Next chapter",
        nowShowing: "Now showing",
        steps: "How a film gets made",
        closing: {
          heading: "Have something to be seen?",
          text: "Tell us who it is for, and we will reply with a quote made for your project.",
        },
        sections: {
          overview: "Overview",
          stills: "Stills",
          credits: "Credits",
          relatedFilms: "Related films",
          faq: "Common questions",
          other: "Other chapters",
        },
      },
    },
    side: { built: "Tech", seen: "Media" },
    shell: {
      home: "Home",
      mainNav: "Main navigation",
      sheetNav: "Site menu",
      footerNav: "Site links",
      nav: {
        built: "Built",
        seen: "Seen",
        work: "Work",
        about: "About",
        contact: "Contact",
        gulf: "Gulf clients",
      },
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
