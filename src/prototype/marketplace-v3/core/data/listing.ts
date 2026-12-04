/**
 * Sample data for the Amazon Listing flow (mirrors the Figma screens: 73 products, 48 / 16 / 9 by score band).
 * No backend — everything is illustrative.
 */

const IMG = "/prototype/marketplace/img";

export const images = {
  angle1: `${IMG}/angle1.webp`,
  angle2: `${IMG}/angle2.webp`,
  lifestyle: [`${IMG}/life1.webp`, `${IMG}/life2.webp`, `${IMG}/life3.webp`, `${IMG}/life4.webp`],
  backgrounds: [`${IMG}/bg1.webp`, `${IMG}/bg2.webp`, `${IMG}/bg3.webp`, `${IMG}/bg4.webp`],
  guide: {
    lifestyle: `${IMG}/pt-lifestyle.webp`,
    infographics: `${IMG}/pt-infographics.webp`,
    retouching: `${IMG}/pt-retouching.webp`,
    aplus: `${IMG}/pt-aplus.webp`,
  },
};

export const accounts = [
  { id: "x", email: "account.x@gmail.com" },
  { id: "y", email: "account.y1@gmail.com" },
];

export const syncProjects = [
  { id: "s1", name: "SKU_01_Footwear", sub: "Footwear collection" },
  { id: "s2", name: "SKU_02_ABC – Duffle bags", sub: "Bags and Luggage" },
  { id: "s3", name: "SKU_03_ABC", sub: "Project name" },
  { id: "s4", name: "SKU_04_ABC", sub: "" },
  { id: "s5", name: "SKU_05_ABC", sub: "Project name" },
];

export type Band = "low" | "mid" | "high";
export const bandOf = (s: number): Band => (s <= 30 ? "low" : s <= 70 ? "mid" : "high");
export const bandLabel: Record<Band, string> = { low: "Low", mid: "Medium", high: "High" };

export type Product = {
  id: string;
  name: string;
  asin: string;
  date: string;
  score: number;
  highInventory: boolean;
  status: "idle" | "production" | "synced";
  hero?: boolean;
};

const names = [
  "Leather Laptop Messenger Bag",
  "Canvas Weekender Duffle",
  "Monogram Duffle Bag",
  "Quilted Crossbody Bag",
  "Travel Toiletry Kit",
  "Hard-shell Cabin Trolley",
  "Woven Straw Tote",
  "Slim Leather Card Holder",
  "Nylon Everyday Backpack",
  "Suede Bucket Bag",
  "Vegan Leather Belt Bag",
  "Packing Cube Set (6 pcs)",
];

/** Deterministic pseudo-random so the list is identical on every render. */
function seeded(n: number) {
  let x = n * 9301 + 49297;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

/** 73 products: first rows follow the Figma list, the rest fill the 48 / 16 / 9 bands exactly. */
export function buildProducts(): Product[] {
  const rnd = seeded(7);
  const head = [5, 10, 20, 30, 10, 20, 40, 50, 70, 80, 100];
  const counts = { low: 48, mid: 16, high: 9 };
  head.forEach((s) => counts[bandOf(s)]--);
  const tail: number[] = [];
  const pick = (min: number, max: number) => min + Math.round((rnd() * (max - min)) / 5) * 5;
  for (let i = 0; i < counts.low; i++) tail.push(pick(5, 30));
  for (let i = 0; i < counts.mid; i++) tail.push(pick(35, 70));
  for (let i = 0; i < counts.high; i++) tail.push(pick(75, 95));
  // Shuffle the tail deterministically.
  for (let i = tail.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [tail[i], tail[j]] = [tail[j], tail[i]];
  }
  const scores = [...head, ...tail];
  return scores.map((score, i) => ({
    id: `p${i + 1}`,
    name: i === 2 ? "Monogram Duffle Bag" : `${names[i % names.length]}${i >= names.length ? ` · ${Math.floor(i / names.length) + 1}` : ""}`,
    asin: `B0${(7_000_000_000 + i * 7919).toString(36).toUpperCase().slice(0, 8)}`,
    date: "Jan 25, 2025",
    score,
    highInventory: i < 4 || (i % 9 === 0 && i > 0),
    status: "idle",
    hero: i === 2,
  }));
}

/* ── Product detail (the hero product) ───────── */

export const heroDetail = {
  listingId: "Amazon_Listing_260420241338",
  category: "Bags and Luggage",
  productType: "Shoulder Bag",
  title: "Leather Bag, Leather Computer Bag For Men",
  improvedTitle: "Monogram Duffle Bag – Full-grain Leather Travel & Weekend Bag with Brass Hardware, Brown",
  description:
    "This mens work bag merges elegance with functionality, crafted from full-grain leather with brass hardware. It's not just an office bag for men.",
  improvedDescription:
    "Travel in timeless style. Crafted from durable coated canvas with full-grain leather trims and polished brass hardware, this duffle carries a weekend's essentials while staying light enough for everyday use.",
  color: "Brown",
  bullets: [
    "Dimension: 27.5 cm in length x 9 cm in width x 19.5 cm in height",
    "Textured style",
    "This hand bag is perfect for women to carry to a mall or family function",
    "The bag has a well stitched inner lining and high quality zippers for easy accessibility and storage",
  ],
  details: [
    ["Fabric type", "100% Polyurethane"],
    ["Closure type", "Pull On"],
  ] as [string, string][],
};

/** Score model for the hero product: each completed suggestion adds points (20 → 82, A+ takes it to 100). */
export const suggestions = [
  { id: "angle", label: "Upload at least 1 more angle", points: 12 },
  { id: "lifestyle", label: "Add at least 1 lifestyle view", points: 10 },
  { id: "infographic", label: "Add an infographic", points: 20 },
  { id: "title", label: "Improve title with keywords", points: 20 },
  { id: "aplus", label: "Add A+ content", points: 18 },
] as const;
export type SuggestionId = (typeof suggestions)[number]["id"];
export const BASE_SCORE = 20;

export const infographicFeatures = ["Zipper type: Single", "Material: Leather", "Pattern: Plain", "Usage: Travel"];

export const brands = ["custom_brand", "esenes_dumpling", "Brand 002"];

/* ── Pricing (credits) ───────────────────────── */
export const price = { lifestyle: 1, infographic: 1, aplusBasic: 5, aplusPremium: 8 };
export const proTouchPrice = { lifestyle: 5, infographic: 15, aplusBasic: 25, aplusPremium: 40 };
