/* global process */
// Single source of truth for public-route SEO metadata.
// Plain data + tiny helpers only: imported by the React <Seo> usage AND by the
// Node postbuild script (scripts/prerender-meta.mjs), so keep it free of JSX,
// asset imports and browser APIs.

export const DEFAULT_SITE_URL = "https://pashumitra.vercel.app";
const env = import.meta.env ?? (typeof process !== "undefined" ? process.env : {});
export const SITE_URL = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
export const SITE_NAME = "PashuMitra";
export const LOCALE = "en_IN";
export const DEFAULT_IMAGE = "/og-image.png";
export const IMAGE_ALT = "PashuMitra logo with the text: livestock healthcare for farmers, veterinary doctors and medical stores";
// Bump when public page content changes; used for sitemap lastmod and the About page.
export const LAST_UPDATED = "2026-11-28";
export const CONTACT_EMAIL = "info.hexcodebreaker@gmail.com";

export const absoluteUrl = (path = "/") => {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

/* ------------------------------ shared copy ------------------------------ */

export const HOME_INTRO = {
  heading: "What is PashuMitra?",
  paragraphs: [
    "PashuMitra is a web platform that connects farmers, veterinary doctors and medical stores in India so that livestock owners can consult doctors, find veterinary medicines nearby and order them from one place.",
    "It is an academic project built by students of U.V. Patel College of Engineering, Ganpat University, Mehsana, Gujarat.",
  ],
  facts: [
    ["Built for", "Farmers, veterinary doctors and medical stores in India"],
    ["Farmers can", "Consult doctors, search medicines at nearby stores, order for delivery or pickup, and request medicine transport"],
    ["Doctors can", "Answer consultation requests from farmers and share awareness posts and campaigns"],
    ["Medical stores can", "List medicine inventory, receive and fulfil farmer requests, and arrange transport between stores"],
    ["Cost", "Creating an account is free"],
  ],
};

export const HOME_FAQS = [
  [
    "What is PashuMitra?",
    "PashuMitra is a web platform that connects farmers, veterinary doctors and medical stores in India. Farmers can consult doctors, search for medicines at nearby stores and order them, while doctors and stores use the same platform to respond.",
  ],
  [
    "Who can use PashuMitra?",
    "Farmers and livestock owners, veterinary doctors and medical stores can use PashuMitra. Each user signs up with the role that fits them and gets the tools for that role.",
  ],
  [
    "How does PashuMitra work?",
    "Create an account for your role. Farmers search medicines, request a consultation and place orders. Doctors answer consultation requests and share awareness posts. Medical stores manage their medicine inventory and fulfil farmer requests.",
  ],
  [
    "Does PashuMitra cost anything?",
    "Creating an account is free. You only pay if you order medicines or request transport services from a medical store.",
  ],
  [
    "Are the doctors and medical stores verified?",
    "Doctors and medical stores submit their registration details when they sign up, and these are reviewed by the PashuMitra admin team as part of account verification.",
  ],
  [
    "How is my data protected?",
    "Accounts are password-protected and your consultation history is available only to you and the doctors you consult. PashuMitra is a student project, so share only the information you need to.",
  ],
];

export const CONTACT_FAQS = [
  ["How can I contact support?", "You can reach us via phone, email, or by filling out the contact form on this page. We are available 24/7 for emergencies."],
  ["What kind of queries can I ask?", "You can ask about veterinary care, medicine availability, transport support, or any technical help regarding our platform."],
  ["How quickly will I get a response?", "Our team usually replies within 24 hours for non-urgent queries. For emergencies, use our phone helpline."],
  ["Is there any cost for asking queries?", "No, asking queries is completely free. You only pay if you order medicines or request transport services."],
  ["Can I order medicines online?", "Yes, our platform allows you to order medicines from verified medical stores directly."],
  ["How do I request urgent medicine delivery?", "If a medicine is out of stock, you can mark it as urgent to trigger a transport request to nearby stores."],
  ["Do I need to register to ask a question?", "No, you can submit queries using the contact form, but registration is required for medicine ordering and transport services."],
  ["Where can I find my previous queries or orders?", "After logging in, you can access your consultation and order history in the dashboard section."],
  ["Can I contact a veterinarian directly?", "Yes, registered users can request consultations with available veterinarians through the platform."],
  ["Are the medical stores verified?", "Yes, all medical stores on our platform go through a verification process to ensure authenticity."],
  ["What should I do if my order is delayed?", "You can contact support via phone or email, and we will track and resolve your order promptly."],
  ["How secure is my data on this platform?", "We use standard encryption and privacy measures to protect your personal and medical information."],
];

/* ------------------------------ JSON-LD ------------------------------ */

const faqLd = (faqs) => ({
  "@type": "FAQPage",
  mainEntity: faqs.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});

const breadcrumbLd = (name, path) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
    { "@type": "ListItem", position: 2, name, item: absoluteUrl(path) },
  ],
});

const graph = (...nodes) => ({ "@context": "https://schema.org", "@graph": nodes });

/* ------------------------------ route table ------------------------------ */

const signupLinks = [
  ["/signup/farmer", "Sign up as a farmer"],
  ["/signup/doctor", "Sign up as a veterinary doctor"],
  ["/signup/store", "Sign up as a medical store"],
];

export const ROUTES = {
  "/": {
    title: "PashuMitra - Livestock Healthcare Platform for India",
    description:
      "PashuMitra is a web platform that connects farmers, veterinary doctors and medical stores in India for livestock consultations, medicine search and ordering.",
    sitemap: true,
    jsonLd: () =>
      graph(
        {
          "@type": "Organization",
          "@id": `${absoluteUrl("/")}#organization`,
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/icon-512.png"),
          description:
            "PashuMitra is a student-built web platform that connects farmers, veterinary doctors and medical stores in India for livestock healthcare.",
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: CONTACT_EMAIL,
          },
        },
        {
          "@type": "WebSite",
          "@id": `${absoluteUrl("/")}#website`,
          name: SITE_NAME,
          url: absoluteUrl("/"),
          inLanguage: "en-IN",
          publisher: { "@id": `${absoluteUrl("/")}#organization` },
        },
        {
          "@type": "WebApplication",
          "@id": `${absoluteUrl("/")}#webapp`,
          name: SITE_NAME,
          url: absoluteUrl("/"),
          description:
            "A web application where farmers consult veterinary doctors, search medicines at nearby medical stores and order them, and where doctors and stores respond to requests.",
          applicationCategory: "HealthApplication",
          operatingSystem: "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          publisher: { "@id": `${absoluteUrl("/")}#organization` },
        },
        faqLd(HOME_FAQS),
      ),
    content: {
      h1: "PashuMitra: livestock healthcare platform for farmers, veterinary doctors and medical stores in India",
      lead: HOME_INTRO.paragraphs[0],
      sections: [
        { h2: HOME_INTRO.heading, paragraphs: HOME_INTRO.paragraphs.slice(1), facts: HOME_INTRO.facts },
        {
          h2: "How does PashuMitra work?",
          paragraphs: ["Pick your role, create an account, and start in three simple steps."],
          subsections: [
            { h3: "Farmers", ordered: ["Search medicines at nearby stores", "Consult a verified veterinary doctor", "Order for delivery or pickup"] },
            { h3: "Veterinary doctors", ordered: ["Create a professional profile", "Answer consultation requests from farmers", "Share awareness articles"] },
            { h3: "Medical stores", ordered: ["List your medicine inventory", "Receive and fulfil farmer requests", "Arrange transport between stores"] },
          ],
        },
        {
          h2: "What can you do on PashuMitra?",
          list: [
            "Medicine search: find which registered stores near you have the veterinary medicine you need.",
            "Doctor consultation: chat with veterinary professionals for advice and guidance on your animals.",
            "Nearby stores: locate the closest medical stores on a map.",
            "Transport requests: arrange medicine transport to remote farms when a store is out of stock.",
            "Community medicine bank: share and receive surplus medicines within the farming community.",
            "Stock planning: help stores prepare for seasonal demand with simple inventory insights.",
          ],
        },
        { h2: "Frequently asked questions", faqs: HOME_FAQS },
        {
          h2: "Create your PashuMitra account",
          paragraphs: ["Choose how you will use the platform. Sign-up takes only a few minutes."],
          links: signupLinks,
        },
      ],
    },
  },

  "/about": {
    title: "About PashuMitra - Student-Built Livestock Care Platform",
    description:
      "PashuMitra is a student project at U.V. Patel College of Engineering that helps farmers in India reach veterinary doctors and medicines. See its services.",
    sitemap: true,
    jsonLd: () =>
      graph(
        {
          "@type": "AboutPage",
          "@id": `${absoluteUrl("/about")}#webpage`,
          url: absoluteUrl("/about"),
          name: "About PashuMitra",
          dateModified: LAST_UPDATED,
          inLanguage: "en-IN",
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
        },
        breadcrumbLd("About", "/about"),
      ),
    content: {
      h1: "About PashuMitra: empowering farmers with digital care",
      lead: "PashuMitra is a student-built web platform that helps farmers in India reach veterinary doctors and medicines directly, bridging the gap between technology and agriculture.",
      sections: [
        {
          h2: "Who builds PashuMitra?",
          paragraphs: [
            "PashuMitra is built by a team of engineering students committed to uplifting India's agricultural community through digital innovation. The platform grew out of a shared vision to give farmers direct access to expert advice, medicine and modern tools.",
            "This project aims to bring transparency, speed and control to the people who feed the nation, whether they need veterinary medicine or expert help.",
          ],
        },
        {
          h2: "What services does PashuMitra offer?",
          list: [
            "Medicine inventory: check availability of veterinary medicines across nearby stores.",
            "Medicine transport: request transport of medicines from alternate nearby stores.",
            "Expert consultation: chat with veterinary doctors for emergencies and guidance.",
            "Emergency helpline: get immediate contact support for animal-related emergencies.",
            "Predictive supply: forecast medicine demand based on seasonal diseases.",
            "Community medicine bank: receive donated medicines from NGOs and government initiatives.",
          ],
        },
        {
          h2: "What does PashuMitra stand for?",
          list: [
            "Trust: registered doctors and stores so you know who you are working with.",
            "Transparency: clear medicine availability and order status, with no middlemen.",
            "Speed: faster access to advice and medicine when animals need care.",
            "Community: shared resources that help every farming household.",
          ],
        },
        {
          h2: "Ready to get started?",
          paragraphs: [
            "Create a free account as a farmer, doctor or medical store and start using PashuMitra today.",
            `Last updated: ${LAST_UPDATED}.`,
          ],
          links: [["/signup", "Get started with PashuMitra"], ["/contact", "Contact the PashuMitra team"]],
        },
      ],
    },
  },

  "/contact": {
    title: "Contact PashuMitra - Email, Phone and Location",
    description:
      "Contact the PashuMitra team by email, phone or message form. Find support details, our Mehsana, Gujarat location and answers to common questions.",
    sitemap: true,
    jsonLd: () =>
      graph(
        {
          "@type": "ContactPage",
          "@id": `${absoluteUrl("/contact")}#webpage`,
          url: absoluteUrl("/contact"),
          name: "Contact PashuMitra",
          inLanguage: "en-IN",
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
        },
        breadcrumbLd("Contact", "/contact"),
        faqLd(CONTACT_FAQS),
      ),
    content: {
      h1: "Contact PashuMitra",
      lead: `You can contact the PashuMitra team by email at ${CONTACT_EMAIL}, by phone, or with the message form on this page. We reply within 24 hours.`,
      sections: [
        {
          h2: "How can I reach PashuMitra?",
          list: [
            "Phone support: +91-9316846548, +91-7043569445, +91-9023897448 (available 24/7 for emergency support).",
            `Email support: ${CONTACT_EMAIL} (we reply within 24 hours).`,
            "Location: U.V. Patel College of Engineering, Ganpat University, Mehsana, Gujarat.",
          ],
        },
        { h2: "Frequently asked questions", faqs: CONTACT_FAQS },
      ],
    },
  },

  "/signup": {
    title: "Sign Up for PashuMitra - Farmer, Doctor or Store",
    description:
      "Choose how to join PashuMitra: sign up free as a farmer, veterinary doctor or medical store and start using the livestock healthcare platform in India.",
    sitemap: true,
    content: {
      h1: "How will you use PashuMitra?",
      lead: "Choose your role to create the right account: farmer, veterinary doctor or medical store.",
      sections: [
        {
          h2: "Sign-up options",
          list: [
            "Farmer: for livestock owners who manage animal health, medicine orders and consultations from home.",
            "Veterinary Doctor: for veterinarians who offer expert consultations, review patient records and contribute to animal wellness.",
            "Medical Store: for pharmacy owners managing veterinary medicine inventory and fulfilling nearby orders and transport requests.",
          ],
          links: signupLinks,
        },
      ],
    },
  },

  "/signup/farmer": {
    title: "Farmer Sign Up - PashuMitra",
    description:
      "Create a free PashuMitra farmer account to consult veterinary doctors, search medicines at nearby stores and order them for your livestock in India.",
    sitemap: true,
    content: {
      h1: "Create your farmer account",
      lead: "Create a free PashuMitra farmer account to consult veterinary doctors, search medicines at nearby stores and order them for your livestock.",
      sections: [
        {
          h2: "What can farmers do on PashuMitra?",
          ordered: ["Search medicines at nearby stores", "Consult a verified veterinary doctor", "Order for delivery or pickup"],
          links: [["/signup", "Choose a different role"], ["/login", "Log in"]],
        },
      ],
    },
  },

  "/signup/doctor": {
    title: "Veterinary Doctor Sign Up - PashuMitra",
    description:
      "Register as a veterinary doctor on PashuMitra to answer consultation requests from farmers, publish awareness posts and support livestock health in India.",
    sitemap: true,
    content: {
      h1: "Create your doctor account",
      lead: "Register as a veterinary doctor on PashuMitra to answer consultation requests from farmers and share awareness articles.",
      sections: [
        {
          h2: "What can veterinary doctors do on PashuMitra?",
          ordered: ["Create a professional profile", "Answer consultation requests from farmers", "Share awareness articles"],
          links: [["/signup", "Choose a different role"], ["/login", "Log in"]],
        },
      ],
    },
  },

  "/signup/store": {
    title: "Medical Store Sign Up - PashuMitra",
    description:
      "Register your medical store on PashuMitra to list veterinary medicine inventory, receive farmer orders and arrange transport between stores in India.",
    sitemap: true,
    content: {
      h1: "Create your medical store account",
      lead: "Register your medical store on PashuMitra to list veterinary medicine inventory and fulfil requests from farmers.",
      sections: [
        {
          h2: "What can medical stores do on PashuMitra?",
          ordered: ["List your medicine inventory", "Receive and fulfil farmer requests", "Arrange transport between stores"],
          links: [["/signup", "Choose a different role"], ["/login", "Log in"]],
        },
      ],
    },
  },

  "/login": {
    title: "Log in - PashuMitra",
    description:
      "Log in to your PashuMitra account as a farmer, veterinary doctor or medical store to manage consultations, medicine orders and livestock care.",
    noindex: true,
    content: {
      h1: "Log in to PashuMitra",
      lead: "Access your animal healthcare dashboard.",
      sections: [{ h2: "New to PashuMitra?", links: [["/signup", "Create an account"]] }],
    },
  },

  "/forgot-password": {
    title: "Reset Your Password - PashuMitra",
    description:
      "Reset your PashuMitra password. Enter your account email to receive a verification code and choose a new password for your farmer, doctor or store account.",
    noindex: true,
    content: {
      h1: "Reset your PashuMitra password",
      lead: "Enter your account email to receive a verification code.",
      sections: [{ h2: "Remembered it?", links: [["/login", "Back to log in"]] }],
    },
  },
};

export const NOT_FOUND_SEO = {
  title: "Page Not Found - PashuMitra",
  description: "The page you are looking for does not exist on PashuMitra.",
  path: "/404",
  noindex: true,
};

export const publicPaths = () => Object.keys(ROUTES);
export const sitemapPaths = () => Object.keys(ROUTES).filter((p) => ROUTES[p].sitemap);

/** Props for <Seo /> for a path in ROUTES. */
export const pageSeo = (path) => {
  const r = ROUTES[path];
  if (!r) throw new Error(`No SEO route defined for ${path}`);
  return {
    title: r.title,
    description: r.description,
    path,
    noindex: !!r.noindex,
    jsonLd: r.jsonLd ? r.jsonLd() : undefined,
  };
};
