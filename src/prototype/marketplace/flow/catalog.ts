/**
 * Maayka's Amazon catalogue for Flow B: 24 fashion listings (women, men, kids; clothing, handbags, footwear).
 * Images are the brand's own product sets, compressed into /public/prototype/marketplace/items/<id>/.
 * Names, copy and scores are illustrative.
 */
import type { Product } from "../core/data/listing";

export type Audience = "Men" | "Women" | "Kids";
export type Kind = "apparel" | "bag" | "shoes";

/** Image roles each product folder can hold. */
type Role = "main" | "back" | "detail" | "closeup" | "model" | "model2" | "life" | "features" | "size";

export type CatalogItem = {
  id: string;
  name: string;
  audience: Audience;
  kind: Kind;
  /** Amazon browse node under the audience. */
  sub: string;
  short: string;
  color: string;
  fabric: string;
  /** Fit for clothing, dimensions for bags, heel for shoes. */
  fit: string;
  occasion: string;
  care: string;
  /** Size range shown in product details. */
  sizes: string;
  features: string[];
  keywords: string[];
  score: number;
  roles: Role[];
  /** The AI isn't sure between two browse nodes. */
  alt?: string;
};

const ALL: Role[] = ["main", "back", "detail", "model", "life", "features", "size"];

export const catalog: CatalogItem[] = [
  { id: "p1", name: "Faux Leather Biker Jacket", audience: "Women", kind: "apparel", sub: "Jackets", short: "Biker Jacket", color: "Burgundy", fabric: "Vegan faux leather", fit: "Cropped fit", occasion: "Evenings & travel", care: "Wipe clean", sizes: "XS–XL", features: ["Asymmetric zip", "Notched collar", "Zip cuffs", "Cropped length"], keywords: ["biker jacket women", "faux leather jacket", "burgundy jacket", "cropped jacket", "vegan leather"], score: 5, roles: ["main", "life"] },
  { id: "p2", name: "Button-down Oxford Shirt", audience: "Men", kind: "apparel", sub: "Shirts", short: "Oxford Shirt", color: "Forest green", fabric: "Washed cotton oxford", fit: "Regular fit", occasion: "Office & weekends", care: "Machine wash cold", sizes: "S–XXL", features: ["Button-down collar", "Chest pocket", "Full sleeves", "Washed finish"], keywords: ["oxford shirt men", "green shirt", "button down shirt", "casual shirt", "cotton shirt"], score: 10, roles: ["main", "back", "model", "life", "features", "size"] },
  { id: "p3", name: "Lace Off-shoulder Bodysuit", audience: "Women", kind: "apparel", sub: "Bodysuits", short: "Lace Bodysuit", color: "Burgundy", fabric: "Stretch lace with a soft lining", fit: "Slim fit", occasion: "Evenings & parties", care: "Hand wash cold", sizes: "XS–XL", features: ["Off-shoulder neckline", "Lace overlay", "Lined bodice", "Snap closure"], keywords: ["lace bodysuit", "off shoulder top", "burgundy bodysuit", "party top women", "lace top"], score: 15, roles: [...ALL, "model2"], alt: "Tops" },
  { id: "p4", name: "Distressed Denim Shorts", audience: "Women", kind: "apparel", sub: "Shorts", short: "Denim Shorts", color: "Light wash", fabric: "Cotton denim", fit: "Mid-rise relaxed fit", occasion: "Summer & weekends", care: "Machine wash inside out", sizes: "XS–XL", features: ["Button & zip fly", "Distressed detail", "Five pockets", "Rolled hem"], keywords: ["denim shorts women", "distressed shorts", "light wash shorts", "summer shorts", "high waist shorts"], score: 30, roles: ALL },
  { id: "p5", name: "Relaxed Crew-neck T-shirt", audience: "Women", kind: "apparel", sub: "T-shirts", short: "Crew T-shirt", color: "Mustard", fabric: "Soft cotton jersey", fit: "Relaxed fit", occasion: "Everyday", care: "Machine wash cold", sizes: "S–XXL", features: ["Classic crew neck", "Soft & breathable", "Dropped shoulder", "Relaxed fit"], keywords: ["mustard t shirt women", "crew neck tee", "oversized t shirt", "cotton t shirt", "basic tee"], score: 10, roles: [...ALL, "model2"] },
  { id: "p6", name: "Belted Shirt Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Shirt Dress", color: "Coral", fabric: "Cotton poplin", fit: "Tie-waist A-line", occasion: "Work & brunch", care: "Machine wash cold", sizes: "S–XL", features: ["Classic collar", "Button front", "Tie-up belt", "Front pockets"], keywords: ["shirt dress women", "coral dress", "belted dress", "midi shirt dress", "work dress"], score: 20, roles: [...ALL, "model2"] },
  { id: "p7", name: "Girls' Polo Top & Leggings Set", audience: "Kids", kind: "apparel", sub: "Clothing sets", short: "Polo Set", color: "Forest green & plaid", fabric: "Cotton piqué and stretch knit", fit: "Peplum top, stretch leggings", occasion: "School & play", care: "Machine wash warm", sizes: "2–8 years", features: ["Polo collar", "Embroidered bear", "Peplum hem", "Stretch leggings"], keywords: ["girls clothing set", "polo top girls", "kids leggings set", "girls outfit", "winter set kids"], score: 40, roles: ALL },
  { id: "p8", name: "Printed Boho Tunic", audience: "Women", kind: "apparel", sub: "Tunics", short: "Boho Tunic", color: "Multicolour", fabric: "Lightweight viscose", fit: "Relaxed, flowy fit", occasion: "Holidays & everyday", care: "Hand wash", sizes: "S–XL", features: ["Scoop neckline", "Flowy sleeves", "Lightweight fabric", "Relaxed fit"], keywords: ["boho tunic women", "printed tunic", "summer top", "kaftan top", "flowy blouse"], score: 50, roles: [...ALL, "model2"] },
  { id: "p9", name: "Striped Button-front Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Striped Dress", color: "Blue stripe", fabric: "Cotton blend", fit: "Tie-waist fit", occasion: "Summer & everyday", care: "Machine wash cold", sizes: "S–XL", features: ["V-neckline", "Button front", "Waist tie", "Cap sleeves"], keywords: ["striped dress women", "button front dress", "blue summer dress", "casual dress", "knee length dress"], score: 70, roles: [...ALL, "model2"] },
  { id: "p10", name: "Ruched Shoulder Bag", audience: "Women", kind: "bag", sub: "Handbags", short: "Shoulder Bag", color: "Burgundy", fabric: "Soft vegan leather", fit: "28 × 18 × 9 cm", occasion: "Everyday & evenings", care: "Wipe clean", sizes: "One size", features: ["Ruched design", "Vegan leather", "Adjustable strap", "Lightweight"], keywords: ["shoulder bag women", "ruched bag", "burgundy handbag", "crossbody bag", "vegan leather bag"], score: 80, roles: ["main", "detail", "model", "life", "features", "size", "model2"] },
  { id: "p11", name: "Structured Tote Bag", audience: "Women", kind: "bag", sub: "Handbags", short: "Tote Bag", color: "Brown & beige", fabric: "Premium PU leather", fit: "33 × 28 × 12 cm", occasion: "Work & travel", care: "Wipe clean", sizes: "One size", features: ["Premium PU leather", "Spacious design", "Sturdy handles", "Detachable strap"], keywords: ["tote bag women", "office bag", "brown handbag", "laptop tote", "structured bag"], score: 90, roles: ALL },
  { id: "p12", name: "Everyday Textured Tote", audience: "Women", kind: "bag", sub: "Handbags", short: "Tote Bag", color: "Powder blue", fabric: "Textured vegan leather", fit: "34 × 28 × 12 cm", occasion: "Work & shopping", care: "Wipe clean", sizes: "One size", features: ["Textured finish", "Spacious design", "Comfortable handles", "Fits a 13-inch laptop"], keywords: ["tote bag women", "blue handbag", "work tote", "shopping bag", "textured tote"], score: 25, roles: ["main", "detail", "model", "life", "features", "size", "model2"] },
  { id: "p13", name: "Embellished Block-heel Slides", audience: "Women", kind: "shoes", sub: "Sandals", short: "Block Heel Slides", color: "Peach", fabric: "Rhinestone-embellished upper", fit: "5 cm block heel", occasion: "Parties & festive", care: "Wipe clean", sizes: "EU 36–40", features: ["Rhinestone cut-outs", "Cushioned footbed", "Stable block heel", "Anti-slip sole"], keywords: ["block heel sandals", "embellished slides", "party heels", "peach sandals", "festive footwear"], score: 20, roles: ALL },
  { id: "p14", name: "Two-strap Block-heel Mules", audience: "Women", kind: "shoes", sub: "Heels", short: "Block Heel Mules", color: "Black & tan", fabric: "Faux leather with a snake-texture strap", fit: "7 cm block heel", occasion: "Work & occasions", care: "Wipe clean", sizes: "EU 36–40", features: ["Dual straps", "Block heel", "Cushioned footbed", "Slip-on"], keywords: ["block heel mules", "black heels women", "slip on heels", "office heels", "two strap sandals"], score: 15, roles: ALL },
  { id: "p15", name: "Crochet Knit Vest", audience: "Women", kind: "apparel", sub: "Sweaters", short: "Knit Vest", color: "Navy", fabric: "Open-knit cotton blend", fit: "Relaxed fit", occasion: "Layering & office", care: "Hand wash cold", sizes: "S–XL", features: ["Open-knit pattern", "Sleeveless", "Button front", "Easy layering"], keywords: ["knit vest women", "crochet vest", "navy sweater vest", "button cardigan", "layering top"], score: 35, roles: ["main", "back", "detail", "model", "features", "size", "model2", "closeup"] },
  { id: "p16", name: "Tailored Single-button Blazer", audience: "Women", kind: "apparel", sub: "Blazers", short: "Tailored Blazer", color: "Red", fabric: "Stretch suiting", fit: "Tailored fit", occasion: "Office & events", care: "Dry clean", sizes: "S–XL", features: ["Notch lapel", "Single button", "Tailored waist", "Full sleeves"], keywords: ["blazer women", "red blazer", "office blazer", "tailored jacket", "formal wear women"], score: 10, roles: ["main", "back", "detail", "model", "features", "size", "model2", "closeup"] },
  { id: "p17", name: "Suede Slingback Heels", audience: "Women", kind: "shoes", sub: "Heels", short: "Slingback Heels", color: "Black", fabric: "Faux suede", fit: "10 cm stiletto", occasion: "Parties & office", care: "Wipe clean", sizes: "EU 36–40", features: ["Pointed toe", "Adjustable buckle", "Cushioned insole", "Slim heel"], keywords: ["slingback heels", "black heels", "pointed toe pumps", "party heels women", "suede heels"], score: 25, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
  { id: "p18", name: "Tropical Print Flip-flops", audience: "Women", kind: "shoes", sub: "Sandals", short: "Flip-flops", color: "Tropical pink", fabric: "EVA sole with a braided strap", fit: "Flat", occasion: "Beach & holidays", care: "Rinse clean", sizes: "EU 36–40", features: ["Lightweight", "Non-slip sole", "Soft braided strap", "Tropical print"], keywords: ["flip flops women", "beach slippers", "printed flip flops", "summer sandals", "tropical"], score: 15, roles: ["main", "back", "detail", "life", "features", "size", "closeup"] },
  { id: "p19", name: "V-neck Fit & Flare Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "V-neck Dress", color: "Royal blue", fabric: "Stretch crepe", fit: "Fit & flare", occasion: "Office & occasions", care: "Machine wash cold", sizes: "S–XL", features: ["V-neckline", "Defined waist", "Back zip", "Knee length"], keywords: ["fit and flare dress", "royal blue dress", "v neck dress", "office dress", "midi dress"], score: 30, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
  { id: "p20", name: "Organic Cotton Bodysuit", audience: "Kids", kind: "apparel", sub: "Baby bodysuits", short: "Baby Bodysuit", color: "White", fabric: "Organic cotton", fit: "Envelope neck, snug fit", occasion: "Everyday", care: "Machine wash warm", sizes: "0–18 months", features: ["Soft & gentle", "Breathable", "Snap closure", "Envelope neck"], keywords: ["baby bodysuit", "onesie", "organic baby clothes", "newborn", "white bodysuit"], score: 10, roles: ["main", "back", "life", "features", "size", "closeup"] },
  { id: "p21", name: "Floral Print Party Dress", audience: "Kids", kind: "apparel", sub: "Girls' dresses", short: "Floral Dress", color: "Cream floral", fabric: "Soft cotton", fit: "Flared skirt", occasion: "Parties & outings", care: "Gentle wash", sizes: "1–6 years", features: ["Scoop neckline", "Gathered waist", "Floral print", "Twirl-friendly skirt"], keywords: ["girls party dress", "floral frock", "kids dress", "birthday dress", "cotton frock"], score: 55, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
  { id: "p22", name: "Flutter-sleeve Dotted Dress", audience: "Kids", kind: "apparel", sub: "Girls' dresses", short: "Flutter Dress", color: "Powder blue", fabric: "Dotted cotton voile", fit: "Gathered waist", occasion: "Parties & summer", care: "Gentle wash", sizes: "2–7 years", features: ["Flutter sleeves", "Lace neckline", "Back buttons", "Gathered waist"], keywords: ["girls dress", "blue frock", "flutter sleeve dress", "summer dress kids", "party frock"], score: 20, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
  { id: "p23", name: "Floral Tie-strap Mini Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Mini Dress", color: "Yellow floral", fabric: "Lightweight viscose", fit: "A-line", occasion: "Brunch & holidays", care: "Hand wash", sizes: "XS–XL", features: ["Sweetheart neckline", "Tie straps", "Floral print", "Mini length"], keywords: ["floral mini dress", "yellow dress", "sundress women", "tie strap dress", "summer dress"], score: 5, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
  { id: "p24", name: "Satin Mini Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Satin Dress", color: "Ivory", fabric: "Satin with stretch", fit: "Fitted", occasion: "Parties & evenings", care: "Dry clean", sizes: "XS–XL", features: ["V-neckline", "Adjustable straps", "Side pockets", "Back zip"], keywords: ["satin mini dress", "ivory dress", "party dress women", "slip dress", "cocktail dress"], score: 75, roles: ["main", "back", "detail", "model", "features", "size", "closeup"] },
];

/**
 * Draft listings on Seller Central (not on Amazon yet), imported only when "Skip 3 draft listings" is unticked.
 * One main photo each and no copy yet, so they start low. Kept separate: not in the 24 above, the catalogue score
 * or Recommendations until published. Photos supplied by the user; details suggested from the photos. (2026-12-06)
 */
export const draftCatalog: CatalogItem[] = [
  { id: "p25", name: "Burgundy Satin Mini Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Burgundy Satin Dress", color: "Burgundy", fabric: "Satin", fit: "Fitted, seamed bodice", occasion: "Parties & evenings", care: "Dry clean", sizes: "XS–XL", features: ["Plunge V-neckline", "Thin straps", "Seamed bodice", "Angled side pockets"], keywords: ["burgundy satin dress", "wine mini dress", "party dress women", "cocktail dress", "satin slip dress"], score: 5, roles: ["main"] },
  { id: "p26", name: "Ivory Satin Plunge Mini Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Ivory Plunge Dress", color: "Ivory", fabric: "Satin", fit: "Fitted, seamed bodice", occasion: "Parties & celebrations", care: "Dry clean", sizes: "XS–XL", features: ["Plunge V-neckline", "Thin straps", "Seamed bodice", "Angled side pockets"], keywords: ["ivory satin dress", "white mini dress", "engagement party dress", "plunge neck dress", "satin cocktail dress"], score: 5, roles: ["main"] },
  { id: "p27", name: "Light Blue Floral Wrap Dress", audience: "Women", kind: "apparel", sub: "Dresses", short: "Floral Wrap Dress", color: "Light blue floral", fabric: "Lightweight printed fabric", fit: "Wrap, tie waist", occasion: "Brunch & summer", care: "Gentle wash", sizes: "XS–XL", features: ["Ruffled wrap neckline", "Flutter sleeves", "Waist tie", "Ruffle hem"], keywords: ["floral wrap dress", "light blue dress", "ruffle dress women", "summer dress", "flutter sleeve dress"], score: 10, roles: ["main"] },
];
export const DRAFTS = draftCatalog.length;

/** The listing the walkthrough opens on. */
export const HERO_ID = "p3";

const DIR = "/prototype/marketplace/items";
const src = (c: CatalogItem, r: Role) => (c.roles.includes(r) ? `${DIR}/${c.id}/${r}.webp` : undefined);

/**
 * One image in a listing. Real files are used whenever the product set has them. Gaps are filled honestly:
 * `crop` is a tighter framing of a real photo (a detail or close-up view), `made` marks an asset Dresma would create
 * that the set doesn't contain, so the UI shows it as created rather than faking a photo.
 */
export type Shot = { src: string; crop?: { x: number; y: number; s: number }; made?: string };

/** Every image a listing can show, in the order Amazon would use them. */
export function imagesFor(c: CatalogItem) {
  const real = (r: Role): Shot | undefined => (src(c, r) ? { src: src(c, r)! } : undefined);
  const main = { src: src(c, "main")! };
  const life = real("life");
  const model = real("model");
  const lifeA = life ?? model;
  const closeOf = (shot: Shot): Shot => ({ src: shot.src, crop: { x: 50, y: 34, s: 1.7 } });
  return {
    main: main.src,
    angles: [main, real("back") ?? real("model2") ?? { src: main.src, made: "Back view" }, real("detail") ?? real("closeup") ?? { src: main.src, crop: { x: 46, y: 28, s: 2.3 } }] as Shot[],
    lifestyle: (lifeA
      ? [lifeA, (life ? model ?? real("model2") : real("model2")) ?? closeOf(lifeA)]
      : [{ src: main.src, made: "Lifestyle view" }, { src: main.src, made: "Lifestyle view" }]) as Shot[],
    features: src(c, "features"),
    size: real("size") ?? { src: main.src, made: c.kind === "bag" ? "Size & capacity guide" : "Size & fit guide" },
    detail: real("detail") ?? real("closeup") ?? ({ src: main.src, crop: { x: 46, y: 28, s: 2.3 } } as Shot),
  };
}

export function catalogProducts(): Product[] {
  return catalog.map((c, i) => ({
    id: c.id,
    name: c.name,
    asin: `B0${(7_000_000_000 + i * 7919).toString(36).toUpperCase().slice(0, 8)}`,
    date: "Oct 18, 2026",
    score: c.score,
    highInventory: i < 4 || i % 7 === 0,
    status: "idle",
    hero: c.id === HERO_ID,
  }));
}

// Drafts are looked up by exact name first, so "Burgundy Satin Mini Dress" never falls back to another "Mini Dress"
const byName = new Map([...catalog, ...draftCatalog].map((c) => [c.name.toLowerCase(), c]));

/** Draft products: SKU only until published; Amazon assigns the ASIN shown after publishing. */
export function draftProducts(): Product[] {
  return draftCatalog.map((c, i) => ({
    id: c.id,
    name: c.name,
    asin: `B0${(7_000_000_000 + (catalog.length + i) * 7919).toString(36).toUpperCase().slice(0, 8)}`,
    date: "Oct 18, 2026",
    score: c.score,
    highInventory: false,
    status: "idle",
  }));
}

/** "Satin Mini Dress · Black" → the Satin Mini Dress entry. Variants share the base product's images and copy. */
export function itemFor(name: string): CatalogItem {
  const base = name.split(" · ")[0].trim().toLowerCase();
  const hit = byName.get(base) ?? catalog.find((c) => base.includes(c.short.toLowerCase()) || c.name.toLowerCase().includes(base));
  if (hit) return hit;
  let h = 0;
  for (const ch of base) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return catalog[h % catalog.length];
}

/** The colour a variant name carries ("· Black"), else the base colour. */
export const colorOf = (name: string) => name.split(" · ")[1]?.trim() || itemFor(name).color;
export const photoFor = (name: string) => imagesFor(itemFor(name)).main;
