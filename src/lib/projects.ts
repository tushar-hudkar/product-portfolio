export type Project = {
  slug: string;
  title: string;
  shortTitle: string;
  cardTitle?: string; // shorter heading for the homepage card
  summary: string;
  headline?: string; // case study page title: the story, not the product name (title stays for cards and metadata)
  intro?: string; // case study page summary under the headline (summary stays for cards)
  company: string;
  year: string;
  platform: string;
  role: string;
  timeline?: string;
  team?: string;
  // section: case study heading the card links to
  highlight?: { value: string; label: string; section?: string; neutral?: boolean }; // neutral: a fact, not a result, so shown in grey, never green
  tags: string[];
  cover: string;
  coverTone: "dark" | "light";
  link?: string; // live product
  hideHeroSummary?: boolean; // omit summary under the title on the case study page
  hideHeroCover?: boolean; // omit cover image on the case study page (still used on cards)
  hideHeroHighlight?: boolean; // omit the metric card in the case study hero (still used on cards)
  figma?: string; // Figma file or prototype
  prototype?: string; // project page with the working prototype
};

export const projects: Project[] = [
  {
    slug: "ai-marketplace-listing",
    title: "AI-Powered Marketplace Listing Platform",
    shortTitle: "AI-powered marketplace listing",
    cardTitle: "Marketplace-ready listings, from one AI-assisted workflow",
    summary:
      "Designing an end-to-end AI experience that transforms fragmented seller workflows into a unified marketplace listing platform.",
    headline: "Helping Amazon sellers improve every listing, without losing control",
    intro:
      "Sellers rebuilt every Amazon listing by hand, across separate tools, agencies and spreadsheets. I designed one AI‑assisted workflow that connects to their Amazon account, shows which listings are weak and why, and leaves every decision that matters with the seller.",
    company: "Dresma",
    year: "2024–25",
    platform: "Web application",
    role: "Senior Product Designer — research, strategy, IA, interaction design",
    timeline: "Feb 2024 – Feb 2025",
    team: "Founders, Product, Engineering and Marketing",
    prototype: "/work/amazon-listing",
    hideHeroHighlight: true,
    highlight: {
      value: "28% → 64%",
      label: "Activation rate",
      section: "Impact",
    },
    tags: ["Generative AI", "B2B SaaS", "E-commerce"],
    cover: "/work/ai-marketplace-listing/cover.webp",
    coverTone: "dark",
    hideHeroCover: true,
  },
  {
    slug: "design-studio",
    title: "Design Studio: Bringing asset creation and production workflows into a more structured, transactional environment",
    shortTitle: "Design Studio",
    cardTitle: "Design Studio: a structured workflow for AI asset creation",
    summary:
      "Reducing the friction between submitting a creative requirement and receiving a production-ready e-commerce asset.",
    company: "Dresma",
    year: "2022–24",
    platform: "Web app",
    role: "Research, end-to-end UX & UI design",
    timeline: "Oct 2022 – Nov 2024",
    team: "Product Manager, Frontend Engineers, Creative Team and junior UI Designer",
    figma: "https://www.figma.com/design/xPGfi8h5cuGjY1dyFsUeIA/Portfolio?node-id=0-1&t=VOs2457bD7hf5NTq-1",
    highlight: {
      value: "9.7% → 58.8%",
      label: "In-studio activation",
      section: "Measuring Success / Metric",
    },
    tags: ["Creative tools", "Workflow design", "AI editing"],
    cover: "/work/design-studio/cover.webp",
    coverTone: "dark",
    hideHeroSummary: true,
  },
  {
    slug: "product-capture-app",
    title: "Mobile-first product photography solution from product capture to publish-ready content",
    shortTitle: "Mobile-first product photography",
    cardTitle: "Mobile-first product photography, from capture to publish",
    summary:
      "Manage product assets without relying entirely on studios and professional photographers.",
    company: "Dresma",
    year: "2023–24",
    platform: "iOS & Android",
    role: "Design team lead — Product strategy",
    timeline: "Sep 2023 – Apr 2024",
    team: "Product, Engineering, AI/ML, Business and Design",
    figma: "https://www.figma.com/design/xPGfi8h5cuGjY1dyFsUeIA/Portfolio?node-id=1-3&t=VOs2457bD7hf5NTq-1",
    highlight: { value: "9 → 4 min", label: "Time to asset", section: "Measuring success" },
    tags: ["Mobile", "AI UX", "Camera"],
    cover: "/work/product-capture-app/cover.webp",
    coverTone: "light",
    hideHeroSummary: true,
    hideHeroCover: true,
  },
  {
    slug: "saas-content-platform",
    title: "A SaaS platform empowering brands to deliver high-impact content across multiple channels",
    shortTitle: "Multichannel content platform",
    cardTitle: "A SaaS platform for multichannel brand content",
    summary:
      "Designed a scalable automation and data retention system to power data-driven decisions across teams.",
    company: "Dresma",
    year: "2022–24",
    platform: "Web app · customer & internal",
    role: "Design team lead — Product strategy",
    team: "Product, Marketing, Technology, Sales, Customer Success",
    highlight: { value: "−48%", label: "Task completion time", section: "Impact" },
    tags: ["B2B SaaS", "Operations", "Systems design"],
    cover: "/work/saas-content-platform/cover.webp",
    coverTone: "dark",
    hideHeroSummary: true,
  },
  {
    slug: "agentic-ai-workflow",
    title: "Workflow that unifies separate linear journeys through an agentic conversational interface",
    shortTitle: "Agentic AI workflow",
    cardTitle: "One agentic chat that unifies separate workflows",
    summary:
      "Design a chat-based agentic system with collaborative agents operating in shared context for a seamless user experience.",
    company: "Dresma",
    year: "2024",
    platform: "Web app",
    role: "Senior Product Designer — AI experience & system design",
    tags: ["Agentic AI", "Conversational UX", "Multi-agent"],
    // Scope, not a result: the five specialist agents named in the case study. Neutral (grey) because the product
    // was pulled early in production; green would read as a success metric. Revisit with the "What happened" section.
    highlight: { value: "5 specialized agents", label: "In one shared conversation", neutral: true },
    cover: "/work/agentic-ai-workflow/cover.webp",
    coverTone: "dark",
    hideHeroSummary: true,
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

// The case study order everywhere: homepage, Work page and each page's "next case study".
export const caseStudyOrder = [
  "ai-marketplace-listing",
  "saas-content-platform",
  "product-capture-app",
  "agentic-ai-workflow",
  "design-studio",
];

export function orderedCaseStudies() {
  return caseStudyOrder.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is Project => !!p);
}

export function getNextProject(slug: string) {
  const list = orderedCaseStudies();
  const i = list.findIndex((p) => p.slug === slug);
  return list[(i + 1) % list.length];
}
