import type {
  AppSettings,
  BriefTemplate,
  FaqItem,
  HelpTopic,
  ProjectBrief,
  TemplateCategory,
  WorkspaceDomain,
} from "../types/briefready";

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    displayName: "",
    email: "",
    workspaceLabel: "Local Workspace",
  },
  appearance: "light",
  defaultDomain: "Website",
  includeClientQuotes: true,
  includeSuggestedDeliverables: true,
  displayClarificationQuestions: true,
  detailLevel: "Balanced",
};

export interface SampleRequestCard {
  id: string;
  title: string;
  description: string;
  domain: WorkspaceDomain;
  iconKey: "cart" | "phone" | "palette";
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequestCard[] = [
  {
    id: "sample-ecommerce",
    title: "E-commerce Website",
    description: "A modern online store with secure payments and great UX.",
    domain: "Website",
    iconKey: "cart",
    text: "Build a modern e-commerce website for my clothing brand. It should have a clean homepage, product catalogue pages with size and color variants, a shopping cart, and secure checkout payments. I need it launched quickly, ideally in 3 weeks, and my budget is tight. We already have product photos ready, but we haven't decided on hosting or the payment gateway yet.",
  },
  {
    id: "sample-mobile",
    title: "Mobile App",
    description: "A fitness app to track workouts and nutrition.",
    domain: "Mobile App",
    iconKey: "phone",
    text: "I want a simple fitness mobile app where users can log daily workouts, track calories and water intake, and see weekly progress charts. It should include user accounts and reminders. I think Android first is good, maybe iOS later. Please send a rough timeline and estimate before we start.",
  },
  {
    id: "sample-branding",
    title: "Branding Project",
    description: "A fresh brand identity for a tech startup.",
    domain: "Branding",
    iconKey: "palette",
    text: "We are launching a new B2B software startup and need a fresh, minimal brand identity. We'd like a logo, color palette, typography recommendations, and a simple brand guidelines PDF. We're not sure if we also need pitch deck templates or social media banners yet. We're aiming to announce next month.",
  },
];

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  "All Templates",
  "Web Development",
  "Mobile Applications",
  "Branding & Design",
  "Marketing",
  "General Projects",
];

export const DEFAULT_TEMPLATES: BriefTemplate[] = [
  {
    id: "tpl-ecommerce-website",
    title: "E-commerce Website Brief",
    description:
      "Online stores, product catalogues and payment integrations.",
    category: "Web Development",
    domain: "E-commerce Website",
    iconKey: "cart",
    sampleRequest:
      "Build an online store with product catalogue pages, category filters, shopping cart, and secure checkout payments. Include order confirmation emails and mobile-responsive design.",
    includedSections: [
      "Storefront & Navigation",
      "Product Catalogue & Variants",
      "Cart & Checkout Flow",
      "Payment & Shipping Setup",
      "Hosting & Launch Timeline",
    ],
    defaultRequirements: [
      {
        title: "Responsive product catalogue",
        description: "Category filtering, search, and detailed product pages.",
        classification: "Confirmed",
        evidenceQuote: "product catalogue pages, category filters",
      },
      {
        title: "Payment gateway selection",
        description: "Confirm Stripe, Razorpay, PayPal, or local provider.",
        classification: "Unclear",
        evidenceQuote: "secure checkout payments",
      },
      {
        title: "Shipping & tax rules",
        description: "Delivery zones, flat-rate vs live carrier rates, and taxes.",
        classification: "Missing",
      },
      {
        title: "Inventory import format",
        description: "Confirm whether product SKU data will be provided in CSV.",
        classification: "Unverified",
      },
    ],
    defaultScopeLedger: [
      {
        item: "Storefront, product pages, cart & checkout UI",
        status: "In Scope",
        notes: "Core MVP customer journey",
      },
      {
        item: "Payment gateway & webhook integration",
        status: "Needs Confirmation",
        notes: "Awaiting merchant account credentials",
      },
      {
        item: "Product photography & copywriting",
        status: "Out of Scope",
        notes: "Expected to be supplied by client",
      },
    ],
    defaultDeliverables: [
      {
        title: "Storefront wireframes & UI design",
        description: "Homepage, catalogue, product detail, and checkout screens.",
        completed: false,
      },
      {
        title: "Responsive e-commerce web app",
        description: "Deployed storefront connected to test payment mode.",
        completed: false,
      },
      {
        title: "Admin order & product handoff guide",
        description: "Short guide for adding SKUs and processing orders.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "Which payment gateway and currencies must be supported at launch?",
        reason: "Determines API integration effort and compliance checks.",
        answered: false,
      },
      {
        question: "Approximately how many products and variants are in the initial catalogue?",
        reason: "Impacts database seeding, filtering, and asset optimization.",
        answered: false,
      },
    ],
  },
  {
    id: "tpl-business-website",
    title: "Business Website Brief",
    description: "Corporate websites, service pages and contact forms.",
    category: "Web Development",
    domain: "Website",
    iconKey: "briefcase",
    sampleRequest:
      "Create a clean corporate website to showcase our company services, case studies, team overview, and a lead-capture contact form.",
    includedSections: [
      "Site Map & Core Pages",
      "Service Showcase",
      "Lead Capture Form",
      "CMS & Content Ownership",
      "SEO & Performance Basics",
    ],
    defaultRequirements: [
      {
        title: "Core company pages",
        description: "Home, About, Services, and Contact pages.",
        classification: "Confirmed",
        evidenceQuote: "company services, team overview, and a lead-capture contact form",
      },
      {
        title: "CMS editing requirements",
        description: "Confirm if non-technical staff need to edit text and case studies.",
        classification: "Unclear",
      },
      {
        title: "Domain & hosting ownership",
        description: "Specify registrar access and preferred deployment host.",
        classification: "Missing",
      },
    ],
    defaultScopeLedger: [
      {
        item: "Responsive marketing website (up to 6 pages)",
        status: "In Scope",
        notes: "Includes desktop, tablet, and mobile layouts",
      },
      {
        item: "Contact form email notifications & spam protection",
        status: "In Scope",
        notes: "Requires destination email address",
      },
      {
        item: "Custom CRM pipeline integration",
        status: "Needs Confirmation",
        notes: "Optional add-on if HubSpot/Salesforce is used",
      },
    ],
    defaultDeliverables: [
      {
        title: "Site map & responsive design mockups",
        description: "Approved layout structure and brand styling.",
        completed: false,
      },
      {
        title: "Production website deployment",
        description: "SSL, mobile QA, and basic on-page SEO metadata.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "Will final copy and brand imagery be ready before development begins?",
        reason: "Prevents schedule delays during page assembly.",
        answered: false,
      },
      {
        question: "Do you need a CMS or blog section for ongoing updates?",
        reason: "Determines whether headless CMS setup is needed.",
        answered: false,
      },
    ],
  },
  {
    id: "tpl-fitness-mobile-app",
    title: "Fitness Tracking Mobile App",
    description:
      "Fitness tracking, user accounts and activity monitoring.",
    category: "Mobile Applications",
    domain: "Mobile App",
    iconKey: "dumbbell",
    sampleRequest:
      "Build a mobile app for logging daily workouts, monitoring nutrition goals, and viewing weekly activity progress with user accounts and push reminders.",
    includedSections: [
      "Platform Targets (iOS / Android)",
      "User Accounts & Onboarding",
      "Workout & Activity Logging",
      "Reminders & Analytics",
      "App Store Release Scope",
    ],
    defaultRequirements: [
      {
        title: "Workout & nutrition tracking",
        description: "Daily logs with exercise history and simple progress charts.",
        classification: "Confirmed",
        evidenceQuote: "logging daily workouts, monitoring nutrition goals",
      },
      {
        title: "Target mobile platforms",
        description: "Clarify Android-only MVP vs simultaneous iOS and Android release.",
        classification: "Unclear",
      },
      {
        title: "Wearable integrations",
        description: "Apple Health / Google Fit sync not yet specified.",
        classification: "Missing",
      },
    ],
    defaultScopeLedger: [
      {
        item: "Authentication, onboarding, workout logs & charts",
        status: "In Scope",
        notes: "Core MVP user flow",
      },
      {
        item: "Push notification reminders",
        status: "Needs Confirmation",
        notes: "Confirm frequency and user preference controls",
      },
      {
        item: "Real-time personal trainer video coaching",
        status: "Out of Scope",
        notes: "Recommended for a later phase",
      },
    ],
    defaultDeliverables: [
      {
        title: "Interactive mobile UI prototype",
        description: "Onboarding, home dashboard, logging, and profile screens.",
        completed: false,
      },
      {
        title: "MVP mobile build & testing instructions",
        description: "Installable test build for stakeholder review.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "Should the first release target Android only, iOS only, or both?",
        reason: "Affects architecture, testing matrix, and store submission fees.",
        answered: false,
      },
      {
        question: "Do users need offline logging support without internet access?",
        reason: "Requires local sync and conflict-resolution logic.",
        answered: false,
      },
    ],
  },
  {
    id: "tpl-brand-identity",
    title: "Brand Identity Design",
    description:
      "Logo design, typography, colour palettes and brand guidelines.",
    category: "Branding & Design",
    domain: "Branding & Design",
    iconKey: "nib",
    sampleRequest:
      "Develop a cohesive visual identity including primary and secondary logo marks, color palette, typography pairings, and a concise brand guidelines document.",
    includedSections: [
      "Brand Positioning & Audience",
      "Logo System & Variations",
      "Color Palette & Typography",
      "Guidelines Document",
      "Revision Rounds & File Formats",
    ],
    defaultRequirements: [
      {
        title: "Core visual identity kit",
        description: "Logo variations, primary/secondary colors, and font pairings.",
        classification: "Confirmed",
        evidenceQuote: "logo marks, color palette, typography pairings",
      },
      {
        title: "Collateral & social templates",
        description: "Confirm if pitch decks, business cards, or social headers are included.",
        classification: "Unclear",
      },
      {
        title: "Reference brands & visual direction",
        description: "Need examples of brands the client admires or wants to avoid.",
        classification: "Missing",
      },
    ],
    defaultScopeLedger: [
      {
        item: "2–3 logo concepts + final vector suite (SVG, PNG, PDF)",
        status: "In Scope",
        notes: "Includes dark and light lockups",
      },
      {
        item: "Concise brand guidelines PDF",
        status: "In Scope",
        notes: "Usage rules, spacing, color codes, typography",
      },
      {
        item: "Printed packaging & stationery production",
        status: "Out of Scope",
        notes: "Vendor printing handled separately",
      },
    ],
    defaultDeliverables: [
      {
        title: "Moodboard & creative direction",
        description: "Two visual direction options prior to logo exploration.",
        completed: false,
      },
      {
        title: "Final logo & asset package",
        description: "Exported web and print-ready vector files.",
        completed: false,
      },
      {
        title: "Brand guidelines PDF",
        description: "Typography, palette values, and clear usage guidance.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "How many revision rounds should be included in the agreed fee?",
        reason: "Protects timeline and design iteration scope.",
        answered: false,
      },
      {
        question: "Who is your primary target audience and what tone should the brand convey?",
        reason: "Guides typography, color contrast, and visual personality.",
        answered: false,
      },
    ],
  },
  {
    id: "tpl-digital-marketing",
    title: "Digital Marketing Campaign",
    description:
      "Campaign objectives, target audience and marketing deliverables.",
    category: "Marketing",
    domain: "Marketing",
    iconKey: "chart",
    sampleRequest:
      "Plan a multi-channel digital marketing campaign to boost awareness and generate leads over 6 weeks, covering social content, ad creative briefs, and KPI reporting.",
    includedSections: [
      "Campaign Goals & KPIs",
      "Target Audience Personas",
      "Channel Mix & Calendar",
      "Creative Assets & Copy",
      "Budget & Reporting Cadence",
    ],
    defaultRequirements: [
      {
        title: "Campaign goal & duration",
        description: "Six-week lead generation and brand awareness campaign.",
        classification: "Confirmed",
        evidenceQuote: "boost awareness and generate leads over 6 weeks",
      },
      {
        title: "Paid advertising budget",
        description: "Monthly ad spend allocation separate from agency/creative fee.",
        classification: "Missing",
      },
      {
        title: "Target social & search channels",
        description: "Confirm priority among Instagram, LinkedIn, Google Ads, or Email.",
        classification: "Unclear",
      },
    ],
    defaultScopeLedger: [
      {
        item: "Campaign strategy & 6-week content calendar",
        status: "In Scope",
        notes: "Includes posting cadence and messaging pillars",
      },
      {
        item: "Paid media ad spend management",
        status: "Needs Confirmation",
        notes: "Client ad account access required",
      },
      {
        item: "Video shoot production",
        status: "Out of Scope",
        notes: "Static & motion-lite templates only unless quoted",
      },
    ],
    defaultDeliverables: [
      {
        title: "Campaign strategy & audience brief",
        description: "Positioning, target segments, funnel stages, and KPIs.",
        completed: false,
      },
      {
        title: "Creative brief & content calendar",
        description: "Scheduled post concepts, captions, and CTAs.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "What single conversion metric defines success for this campaign?",
        reason: "Ensures creative, landing pages, and reporting align.",
        answered: false,
      },
      {
        question: "Is there a separate budget reserved for paid ad spend?",
        reason: "Clarifies whether organic reach or paid acquisition is primary.",
        answered: false,
      },
    ],
  },
  {
    id: "tpl-general-software",
    title: "General Software Project",
    description:
      "Software requirements, features and technical expectations.",
    category: "General Projects",
    domain: "General Software",
    iconKey: "code",
    sampleRequest:
      "Outline a custom web application with user roles, core workflow automation, reporting dashboard, and reliable deployment requirements.",
    includedSections: [
      "Problem Statement & Goals",
      "User Roles & Permissions",
      "Core Functional Modules",
      "Integrations & Security",
      "Milestones & Acceptance Criteria",
    ],
    defaultRequirements: [
      {
        title: "User authentication & roles",
        description: "Standard login with role-based access levels.",
        classification: "Confirmed",
        evidenceQuote: "custom web application with user roles",
      },
      {
        title: "Third-party API integrations",
        description: "Confirm external services, webhooks, or legacy data imports.",
        classification: "Unclear",
      },
      {
        title: "Security & compliance standards",
        description: "Specify GDPR, SOC 2, SSO, or internal audit expectations.",
        classification: "Missing",
      },
      {
        title: "Target user concurrency",
        description: "Estimated active users to validate hosting tier.",
        classification: "Unverified",
      },
    ],
    defaultScopeLedger: [
      {
        item: "Core application architecture & database schema",
        status: "In Scope",
        notes: "Scoped to Phase 1 MVP modules",
      },
      {
        item: "Role-based dashboard & reporting view",
        status: "In Scope",
        notes: "Standard exportable CSV views",
      },
      {
        item: "Legacy system data migration",
        status: "Needs Confirmation",
        notes: "Depends on source format quality",
      },
    ],
    defaultDeliverables: [
      {
        title: "Technical requirements specification",
        description: "Architecture diagram, data model, and API contract.",
        completed: false,
      },
      {
        title: "Working staging environment",
        description: "Deployable MVP build for user acceptance testing.",
        completed: false,
      },
    ],
    defaultQuestions: [
      {
        question: "Who are the key user roles and what actions should each role perform?",
        reason: "Defines authorization boundaries before backend schema design.",
        answered: false,
      },
      {
        question: "What is the hard launch deadline or milestone driving this project?",
        reason: "Helps separate MVP must-haves from Phase 2 enhancements.",
        answered: false,
      },
    ],
  },
];

export const INITIAL_SAMPLE_BRIEFS: ProjectBrief[] = [
  {
    id: "brief-clothing-website",
    title: "Clothing Brand Website",
    subtitle: "Modern e-commerce website for clothing brand",
    domain: "E-commerce Website",
    status: "Ready",
    createdAt: "2025-12-10T14:30:00.000Z",
    updatedAt: "2025-12-11T10:15:00.000Z",
    sourceLabel: "Sample Brief",
    clientMessage:
      "Build a modern website for my clothing brand. It should have a homepage, product pages with size guides, cart, and a contact form. I need it in two weeks. I will provide the product photos, but I am not sure about the hosting or payment gateway yet.",
    requirements: [
      {
        id: "req-cw-1",
        title: "Homepage & product pages",
        description: "Responsive storefront showcasing clothing collections and size guides.",
        classification: "Confirmed",
        evidenceQuote: "It should have a homepage, product pages with size guides",
      },
      {
        id: "req-cw-2",
        title: "Contact form & inquiry flow",
        description: "Simple customer support contact page connected to email.",
        classification: "Confirmed",
        evidenceQuote: "and a contact form.",
      },
      {
        id: "req-cw-3",
        title: "Two-week delivery timeline",
        description: "Aggressive deadline needs confirmation against payment & inventory setup.",
        classification: "Unclear",
        evidenceQuote: "I need it in two weeks.",
      },
      {
        id: "req-cw-4",
        title: "Hosting & payment provider",
        description: "Client has not finalized hosting platform or checkout processor.",
        classification: "Missing",
        evidenceQuote: "I am not sure about the hosting or payment gateway yet.",
      },
      {
        id: "req-cw-5",
        title: "Product photo resolution",
        description: "Verify aspect ratios and background consistency before upload.",
        classification: "Unverified",
        evidenceQuote: "I will provide the product photos",
      },
    ],
    scopeLedger: [
      {
        id: "sc-cw-1",
        item: "Responsive storefront, product grid, detail & contact pages",
        status: "In Scope",
        notes: "Desktop and mobile layouts included",
      },
      {
        id: "sc-cw-2",
        item: "Checkout & payment gateway integration",
        status: "Needs Confirmation",
        notes: "Blocked until merchant account is selected",
      },
      {
        id: "sc-cw-3",
        item: "Product photography & retouching",
        status: "Out of Scope",
        notes: "Supplied by client",
      },
    ],
    deliverables: [
      {
        id: "del-cw-1",
        title: "Storefront UI mockups",
        description: "Homepage, collection, product page, and cart designs.",
        completed: true,
      },
      {
        id: "del-cw-2",
        title: "Responsive e-commerce build",
        description: "Front-end storefront with mobile-friendly navigation.",
        completed: false,
      },
      {
        id: "del-cw-3",
        title: "Launch & handoff checklist",
        description: "Domain, SSL, payment testing, and image upload guide.",
        completed: false,
      },
    ],
    clarificationQuestions: [
      {
        id: "q-cw-1",
        question: "Which payment gateway should we integrate (Stripe, Razorpay, Shopify Payments)?",
        reason: "Required to complete checkout flow and test transactions.",
        answered: false,
      },
      {
        id: "q-cw-2",
        question: "Can we phase the launch (catalog first, online checkout next) to hit the two-week target?",
        reason: "Reduces risk of rushing payment & tax compliance.",
        answered: false,
      },
    ],
  },
  {
    id: "brief-fitness-app",
    title: "Fitness Tracking App",
    subtitle: "Mobile app for fitness tracking",
    domain: "Mobile App",
    status: "In Progress",
    createdAt: "2025-12-08T18:20:00.000Z",
    updatedAt: "2025-12-09T17:40:00.000Z",
    sourceLabel: "Sample Brief",
    clientMessage:
      "I want a simple mobile app for tracking daily workouts and nutrition. Users should log exercises, meals, and see weekly progress. Android first is fine, maybe iOS later. Send a rough estimate before we start.",
    requirements: [
      {
        id: "req-fa-1",
        title: "Daily workout & meal logging",
        description: "Quick-add entries for sets, reps, calories, and water intake.",
        classification: "Confirmed",
        evidenceQuote: "Users should log exercises, meals, and see weekly progress.",
      },
      {
        id: "req-fa-2",
        title: "Platform rollout (Android vs iOS)",
        description: "Confirm whether cross-platform framework should be used for future iOS.",
        classification: "Unclear",
        evidenceQuote: "Android first is fine, maybe iOS later.",
      },
      {
        id: "req-fa-3",
        title: "Nutrition database source",
        description: "No API or manual food list preference provided yet.",
        classification: "Missing",
      },
    ],
    scopeLedger: [
      {
        id: "sc-fa-1",
        item: "User auth, workout logger & weekly summary charts",
        status: "In Scope",
        notes: "Android MVP target",
      },
      {
        id: "sc-fa-2",
        item: "iOS App Store submission",
        status: "Out of Scope",
        notes: "Deferred to Phase 2",
      },
    ],
    deliverables: [
      {
        id: "del-fa-1",
        title: "Mobile user flow & wireframes",
        description: "Screen map covering onboarding, logging, and insights.",
        completed: true,
      },
      {
        id: "del-fa-2",
        title: "Rough project estimate & milestone plan",
        description: "Cost and timeline split by MVP vs Phase 2.",
        completed: false,
      },
    ],
    clarificationQuestions: [
      {
        id: "q-fa-1",
        question: "Do you expect users to search a pre-built food database or enter calories manually?",
        reason: "External nutrition APIs carry licensing fees and integration effort.",
        answered: false,
      },
    ],
  },
  {
    id: "brief-cafe-branding",
    title: "Branding for Café",
    subtitle: "Logo and brand identity design",
    domain: "Branding & Design",
    status: "Completed",
    createdAt: "2025-12-05T13:15:00.000Z",
    updatedAt: "2025-12-06T11:20:00.000Z",
    sourceLabel: "Sample Brief",
    clientMessage:
      "We are opening a specialty neighborhood café and need a warm, memorable logo, cup stamp mark, earth-toned color palette, and menu typography guidelines before launch next month.",
    requirements: [
      {
        id: "req-bc-1",
        title: "Primary logo & cup stamp mark",
        description: "Simplified monochrome mark suitable for kraft cups and signage.",
        classification: "Confirmed",
        evidenceQuote: "memorable logo, cup stamp mark",
      },
      {
        id: "req-bc-2",
        title: "Earth-toned palette & typography",
        description: "HEX, RGB, and CMYK values plus menu font pairings.",
        classification: "Confirmed",
        evidenceQuote: "earth-toned color palette, and menu typography guidelines",
      },
    ],
    scopeLedger: [
      {
        id: "sc-bc-1",
        item: "Logo suite, stamp mark & mini brand guide",
        status: "In Scope",
        notes: "Delivered in SVG, PNG, and PDF formats",
      },
    ],
    deliverables: [
      {
        id: "del-bc-1",
        title: "Final logo & stamp vector files",
        description: "Print and digital-ready logo lockups.",
        completed: true,
      },
      {
        id: "del-bc-2",
        title: "Café brand guidelines PDF",
        description: "Colors, menu fonts, and usage rules.",
        completed: true,
      },
    ],
    clarificationQuestions: [
      {
        id: "q-bc-1",
        question: "What minimum print diameter does your cup supplier need for the stamp mark?",
        reason: "Ensures line thickness stays legible when printed.",
        answered: true,
        answer: "40mm minimum diameter on 12oz kraft cups.",
      },
    ],
  },
  {
    id: "brief-digital-marketing",
    title: "Digital Marketing Campaign",
    subtitle: "Social media and content strategy",
    domain: "Marketing",
    status: "Draft",
    createdAt: "2025-12-02T16:45:00.000Z",
    updatedAt: "2025-12-03T14:30:00.000Z",
    sourceLabel: "Sample Brief",
    clientMessage:
      "We need help planning our Q1 social media and content strategy to grow organic reach and promote our new product release. Not sure about paid ads budget yet.",
    requirements: [
      {
        id: "req-dm-1",
        title: "Q1 organic content plan",
        description: "Weekly editorial calendar aligned to product launch milestones.",
        classification: "Confirmed",
        evidenceQuote: "Q1 social media and content strategy to grow organic reach",
      },
      {
        id: "req-dm-2",
        title: "Paid ad budget & channels",
        description: "Confirm whether paid promotion is included in Q1 scope.",
        classification: "Missing",
        evidenceQuote: "Not sure about paid ads budget yet.",
      },
    ],
    scopeLedger: [
      {
        id: "sc-dm-1",
        item: "Editorial calendar & messaging pillars",
        status: "In Scope",
        notes: "Covers 12 weeks of launch content",
      },
      {
        id: "sc-dm-2",
        item: "Paid media spend & optimization",
        status: "Needs Confirmation",
        notes: "Pending budget approval",
      },
    ],
    deliverables: [
      {
        id: "del-dm-1",
        title: "Q1 content strategy deck",
        description: "Audience personas, channels, and launch schedule.",
        completed: false,
      },
    ],
    clarificationQuestions: [
      {
        question: "Which social platforms currently drive the highest engagement?",
        id: "q-dm-1",
        reason: "Focuses creative output on high-return channels.",
        answered: false,
      },
    ],
  },
];

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "topic-analyse",
    title: "How to analyse a client request",
    iconKey: "activity",
    summary:
      "Paste raw client messages from email, WhatsApp, or Slack into the Workspace to organize them into a structured brief.",
    steps: [
      "Open the Workspace screen from the left sidebar.",
      "Paste the client's original message into Step 1 (up to 5,000 characters), or pick one of the three sample requests.",
      "Optionally choose a Project Domain in Step 2 to categorize your brief.",
      "Select Analyze Request to open the Brief Analysis view. Note: automated AI extraction requires connecting the FastAPI + Gemini backend; until connected, BriefReady opens a local editable draft preserving the client message.",
    ],
    tip: "Keep the client's exact wording intact so every requirement stays traceable to source evidence.",
  },
  {
    id: "topic-confirmed",
    title: "Understanding Confirmed requirements",
    iconKey: "confirmed",
    summary:
      "Confirmed requirements are items explicitly stated and unambiguous in the client's original message.",
    steps: [
      "Look for clear deliverables, specific pages, platforms, or stated assets.",
      "Attach the exact client quote as evidence so stakeholders agree on what was promised.",
      "Move items out of Confirmed if later messages introduce ambiguity.",
    ],
    tip: "Confirmed items form the safest foundation for estimates and milestone planning.",
  },
  {
    id: "topic-unclear",
    title: "Understanding Unclear requirements",
    iconKey: "unclear",
    summary:
      "Unclear requirements are mentioned by the client, but the scope, priority, or technical detail is vague.",
    steps: [
      "Examples include 'make it modern', 'tight budget', 'maybe iOS later', or 'ASAP'.",
      "Flag them as Unclear in the requirement classifier so they stand out in amber.",
      "Pair each unclear item with a targeted clarification question.",
    ],
    tip: "Resolving unclear requirements before quoting prevents scope creep mid-project.",
  },
  {
    id: "topic-missing",
    title: "Understanding Missing information",
    iconKey: "missing",
    summary:
      "Missing information covers essential project inputs that the client never mentioned at all.",
    steps: [
      "Common gaps include hosting, payment gateway, content ownership, budget range, and launch deadline.",
      "Document missing items explicitly so clients see what decisions are still needed.",
      "Track missing inputs as follow-up items before signing off the brief.",
    ],
    tip: "A short checklist of missing decisions speeds up client kickoff calls.",
  },
  {
    id: "topic-unverified",
    title: "Understanding Unverified information",
    iconKey: "unverified",
    summary:
      "Unverified information includes assumptions, third-party dependencies, or client-supplied assets that haven't been inspected yet.",
    steps: [
      "Examples: 'we already have product photos' or 'existing API should support sync'.",
      "Mark these as Unverified until you confirm file quality, credentials, or technical feasibility.",
      "Promote them to Confirmed once verified during discovery.",
    ],
    tip: "Separating Unverified from Confirmed keeps delivery estimates honest.",
  },
  {
    id: "topic-ledger",
    title: "Editing the Scope Ledger",
    iconKey: "ledger",
    summary:
      "The Scope Ledger gives a clear boundary table showing what is In Scope, Out of Scope, or Needs Confirmation.",
    steps: [
      "Open any brief in Brief Analysis and scroll to the Scope Ledger section.",
      "Add new line items for features, integrations, or excluded services.",
      "Toggle each row's status and add brief notes explaining ownership or dependencies.",
    ],
    tip: "Listing Out of Scope items politely is one of the best ways to avoid misunderstandings.",
  },
  {
    id: "topic-deliverables",
    title: "Managing deliverables",
    iconKey: "deliverables",
    summary:
      "Track tangible handoffs such as wireframes, prototypes, builds, vector assets, or documentation.",
    steps: [
      "Check Settings to ensure 'Include suggested deliverables' is turned on.",
      "Add, rename, or remove deliverables inside the Brief Analysis screen.",
      "Check off items as work progresses and update the brief status accordingly.",
    ],
    tip: "Focus deliverables on outcomes a client can review and approve.",
  },
  {
    id: "topic-questions",
    title: "Using clarification questions",
    iconKey: "questions",
    summary:
      "Turn every Unclear, Missing, or Unverified gap into a concise question you can send straight to your client.",
    steps: [
      "Review the Clarification Questions panel inside Brief Analysis.",
      "Add context explaining why each answer matters for timeline or cost.",
      "Copy individual questions or export the full brief in Markdown format.",
      "Record the client's reply directly in the card and mark it answered.",
    ],
    tip: "Limit kickoff emails to 5–7 high-impact questions so clients respond faster.",
  },
  {
    id: "topic-save",
    title: "Editing and saving project briefs",
    iconKey: "save",
    summary:
      "Save working briefs locally, duplicate them for similar proposals, or adjust status as projects advance.",
    steps: [
      "Click Save Brief inside Brief Analysis to persist edits to browser storage.",
      "Visit Past Briefs to search, filter by date or status, edit, duplicate, or delete briefs.",
      "Use Copy Brief to paste a clean formatted summary into email, Notion, or Docs.",
    ],
    tip: "Because briefs are currently saved in your browser's localStorage, clearing browser data or clicking Clear History in Settings will remove them.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    question: "How does BriefReady analyse client messages?",
    answer:
      "BriefReady is designed to connect to a FastAPI + Gemini backend that extracts requirements, client evidence quotes, Scope Ledger items, deliverables, and clarification questions. In this frontend-only build, no live AI API call is made—instead, submitting a message opens an editable Brief Analysis draft with your original client message preserved so you can structure and save the brief manually until the backend is connected.",
  },
  {
    id: "faq-2",
    question: "What is the difference between Unclear and Missing?",
    answer:
      "Unclear means the client mentioned a requirement, but the details are vague or open to interpretation (for example, 'make it fast' or 'tight budget'). Missing means an essential detail wasn't mentioned at all (such as hosting, target platform, or payment provider).",
  },
  {
    id: "faq-3",
    question: "Can I edit the generated requirements?",
    answer:
      "Yes. In the Brief Analysis view you can add, edit, reclassify (Confirmed, Unclear, Missing, Unverified), attach client evidence quotes, and delete requirements, Scope Ledger entries, deliverables, and clarification questions.",
  },
  {
    id: "faq-4",
    question: "Can I copy my final project brief?",
    answer:
      "Yes. Use the Copy Brief button inside Brief Analysis (or from a Past Brief preview) to copy a clean, formatted Markdown version including your active Settings preferences for client quotes, deliverables, and clarification questions.",
  },
  {
    id: "faq-5",
    question: "Where are my previously saved briefs stored?",
    answer:
      "In this frontend build, all saved briefs, custom templates, and settings are stored locally inside your browser using localStorage. You can inspect usage or clear saved history anytime in Settings → Data and Saved Briefs.",
  },
  {
    id: "faq-6",
    question: "Do I need an account to use BriefReady?",
    answer:
      "No account is required right now. You can optionally enter a display name and email under Settings → Profile Information to personalize your local workspace avatar and preferences.",
  },
];
