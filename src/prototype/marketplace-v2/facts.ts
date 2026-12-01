/**
 * Product page facts that sit outside the listing score: offer (used by Insights), variations, product details,
 * hidden search terms and identifiers. All illustrative and deterministic per listing (no randomness between renders).
 * None of these change the score: the score measures how complete and appealing the content is; these are
 * facts the seller owns or signals from Amazon. A missing required detail is a "check first" warning instead.
 */
import { itemFor, type CatalogItem } from "./catalog";

/** A stable 0–1 number per listing and salt. */
const h = (n: number, salt: number) => {
  const x = Math.sin((n + 1) * 9301 + salt * 49297) * 233280;
  return x - Math.floor(x);
};
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** Prices end in 99, as Maayka's do. */
const to99 = (n: number) => Math.max(1, Math.round(n / 100)) * 100 - 1;

export type Offer = { price: string; mrp: string; off: number; stock: number; low: boolean; fulfilment: string };

export function offerFor(name: string, index: number, highInventory = false): Offer {
  const c = itemFor(name);
  const [lo, hi] = c.kind === "bag" ? [1499, 3499] : c.kind === "shoes" ? [1299, 2799] : c.audience === "Kids" ? [599, 1299] : [899, 2999];
  const sale = to99(lo + h(index, 1) * (hi - lo));
  const mrp = to99(sale * (1.4 + h(index, 2) * 0.4));
  const stock = highInventory ? 120 + Math.round(h(index, 3) * 200) : 4 + Math.round(h(index, 3) * 60);
  return {
    price: inr(sale),
    mrp: inr(mrp),
    off: Math.round((1 - sale / mrp) * 100),
    stock,
    low: stock < 10,
    fulfilment: index % 2 === 0 ? "Fulfilled by Amazon" : "Shipped by Maayka",
  };
}

/* ── Variations: the other colours and sizes under the same parent listing ── */

const otherColours = ["Black", "Tan", "Olive", "Navy", "Ivory", "Grey", "Emerald", "Blush", "Mocha"];
/** Colours the photos already show, or that exist as listings elsewhere in the prototype (sync, Seller Central pool). */
const knownColours: Record<string, string[]> = {
  p1: ["Tan"],
  p10: ["Grey"],
  p19: ["Emerald"],
  p24: ["Black"],
  p12: ["Grey"],
};

export type Variations = { colours: { name: string; current: boolean }[]; sizes: string[]; sizeNote?: string };

const LETTERS = ["XS", "S", "M", "L", "XL", "XXL"];

function sizesOf(c: CatalogItem): { sizes: string[]; note?: string } {
  const m = c.sizes.match(/^(XS|S|M|L|XL|XXL)–(XS|S|M|L|XL|XXL)$/);
  if (m) return { sizes: LETTERS.slice(LETTERS.indexOf(m[1]), LETTERS.indexOf(m[2]) + 1) };
  const eu = c.sizes.match(/^EU (\d+)–(\d+)$/);
  if (eu) return { sizes: Array.from({ length: +eu[2] - +eu[1] + 1 }, (_, i) => `EU ${+eu[1] + i}`) };
  return { sizes: [], note: c.sizes };
}

export function variationsFor(name: string, index: number): Variations {
  const c = itemFor(name);
  const mine = name.split(" · ")[1]?.trim() || c.color;
  const extra = knownColours[c.id] ?? [];
  const pool = otherColours.filter((x) => x !== mine && x !== c.color && !extra.includes(x));
  const n = 1 + Math.floor(h(index, 4) * 2);
  const more = Array.from({ length: n }, (_, i) => pool[Math.floor(h(index, 5 + i) * pool.length)]).filter((x, i, xs) => xs.indexOf(x) === i);
  const colours = [mine, c.color, ...extra, ...more].filter((x, i, xs) => xs.indexOf(x) === i).slice(0, 4);
  const { sizes, note } = sizesOf(c);
  return { colours: colours.map((x) => ({ name: x, current: x === mine })), sizes, sizeNote: note };
}

/* ── Product details: Amazon's attribute table for the category ── */

export type DetailRow = {
  label: string;
  value?: string;
  /** Filled in by ListAI from the photos and copy (the rest came from Amazon). */
  ai?: boolean;
  /** Amazon needs it for this category. */
  required?: boolean;
};

const fitLabel = { apparel: "Fit", bag: "Dimensions", shoes: "Heel" } as const;

/**
 * The details table. ListAI fills what it can see or read (style, occasion) when it writes the copy; until then
 * those rows are empty. Fabric composition, origin and the like are the seller's: ListAI never guesses them.
 */
export function detailsFor(name: string, brand: string, copyDone: boolean): DetailRow[] {
  const c = itemFor(name);
  const colour = name.split(" · ")[1]?.trim() || c.color;
  return [
    { label: "Brand", value: brand, required: true },
    { label: "Colour", value: colour, required: true },
    { label: c.kind === "apparel" ? "Material" : "Outer material", value: c.fabric, required: true },
    { label: "Department", value: c.audience === "Kids" ? "Girls" : c.audience, required: true },
    { label: fitLabel[c.kind], value: c.fit },
    { label: "Size", value: c.sizes, required: true },
    { label: "Style", value: copyDone ? c.features.slice(0, 2).join(", ") : undefined, ai: true },
    { label: "Occasion", value: copyDone ? c.occasion : undefined, ai: true },
    { label: "Care", value: c.care },
    { label: "Country of origin", value: "India", required: true },
  ];
}

/* ── Hidden search terms (Amazon's "generic keywords", 249 bytes, never shown to shoppers) ── */

const synonyms = {
  apparel: {
    Women: ["ladies", "womens clothing", "western wear", "stylish", "trendy", "casual", "outfit", "gift for her", "girlfriend", "wife"],
    Men: ["mens", "gents", "formal", "casual wear", "regular", "smart", "outfit", "gift for him", "husband", "boyfriend"],
    Kids: ["girls", "children", "kids wear", "toddler", "baby girl", "birthday outfit", "comfortable", "gift for kids"],
  },
  bag: ["purse", "sling bag", "ladies bag", "hand bag", "side bag", "college", "office", "party", "stylish", "trendy", "girls", "gift for her", "wife", "girlfriend"],
  shoes: ["ladies footwear", "chappal", "sandal", "comfortable", "stylish", "party wear", "office", "daily use", "girls", "gift for her", "wife"],
};

/** A second set of words, so a regenerated take reads differently (not the same words reordered). */
const synonymsAlt = {
  apparel: {
    Women: ["ladies wear", "party wear", "office wear", "daily wear", "date night", "travel outfit", "festive wear", "birthday gift", "gift for wife", "college wear"],
    Men: ["mens wear", "office wear", "party wear", "daily wear", "travel", "weekend", "gift for husband", "birthday gift", "festive", "college"],
    Kids: ["kids clothes", "girls wear", "party wear", "school", "playwear", "festive", "birthday gift", "return gift", "toddler girl", "baby"],
  },
  bag: ["handbag women", "shoulder purse", "crossbody", "tote", "work bag", "travel bag", "party purse", "birthday gift", "gift for wife", "college bag"],
  shoes: ["womens sandals", "block heels", "party heels", "office footwear", "daily wear", "festive footwear", "wedding", "birthday gift", "gift for wife", "comfortable heels"],
};

export const SEARCH_TERM_BYTES = 249;

/** Other words shoppers use for the product that the title doesn't (Amazon ignores repeats): synonyms, gifting,
 *  occasions. The shoppers' main searches are handled by the keyword chips and the title. */
export function searchTermsFor(name: string, title: string, take = 0): { text: string; bytes: number } {
  const c = itemFor(name);
  const inTitle = new Set(title.toLowerCase().split(/[^a-z0-9]+/));
  // A regenerated take alternates between two word sets and rotates within them, so each take is visibly new
  const pool = take % 2 === 1 ? synonymsAlt : synonyms;
  const base = c.kind === "apparel" ? pool.apparel[c.audience] : pool[c.kind];
  const k = Math.floor(take / 2) % base.length;
  const syn = [...base.slice(k), ...base.slice(0, k)];
  // Phrases stay whole ("gift for her"); a phrase is dropped only when the title already has all its words
  const used = new Set(inTitle);
  // The shoppers' searches (keyword chips) are covered through the title, so they stay out of here: the chips stay true
  const words = [...syn, c.color.toLowerCase(), c.occasion.toLowerCase().replace(/ & /g, " ")].filter((ph) => {
    const ws = ph.split(/\s+/);
    if (ws.every((w) => used.has(w))) return false;
    ws.forEach((w) => used.add(w));
    return true;
  });
  let text = "";
  for (const w of words) {
    const next = text ? `${text} ${w}` : w;
    if (new TextEncoder().encode(next).length > SEARCH_TERM_BYTES) break;
    text = next;
  }
  return { text, bytes: new TextEncoder().encode(text).length };
}

/* ── Identifiers ── */

/** A valid EAN-13 with India's 890 prefix. */
function ean(index: number) {
  const body = `890${String(Math.floor(1e9 + h(index, 7) * 8.99e9)).slice(0, 9)}`;
  const sum = [...body].reduce((s, d, i) => s + +d * (i % 2 ? 3 : 1), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

export function idsFor(index: number, sku?: string) {
  return { sku: sku ?? `MYK-${1001 + index}`, ean: ean(index) };
}

/* ── Hidden search terms: checks shared by the field, the keyword chips and edits ── */

export const bytesOf = (t: string) => new TextEncoder().encode(t).length;
const wordsOf = (t: string) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Words in the terms that the title already has (Amazon ignores them, so they waste bytes). */
/** Small words Amazon ignores in search anyway: never flagged as repeats. */
const STOP = new Set(["for", "and", "the", "with", "her", "his", "you", "your", "our", "from", "into", "made"]);
export function repeatsOfTitle(terms: string, title: string): string[] {
  const t = new Set(wordsOf(title));
  return [...new Set(wordsOf(terms).filter((w) => t.has(w) && w.length > 2 && !STOP.has(w)))];
}
/** The terms without words the title already has, and without words repeated within the terms (Amazon ignores both). */
export const withoutRepeats = (terms: string, title: string) => {
  const rep = new Set(repeatsOfTitle(terms, title));
  const seen = new Set<string>();
  return terms
    .split(/\s+/)
    .filter((w) => {
      const k = w.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!w || rep.has(k) || (k.length > 2 && !STOP.has(k) && seen.has(k))) return false;
      seen.add(k);
      return true;
    })
    .join(" ");
};
/** Does the terms text cover a search phrase (all its words)? */
export const termsCover = (terms: string, phrase: string) => {
  const t = new Set(wordsOf(terms));
  return wordsOf(phrase).every((w) => t.has(w));
};
/** The terms with a phrase's words taken out (for "Remove from hidden search terms"). */
export const termsWithout = (terms: string, phrase: string) => {
  const drop = new Set(wordsOf(phrase));
  return terms.split(/\s+/).filter((w) => w && !drop.has(w.toLowerCase().replace(/[^a-z0-9]/g, ""))).join(" ");
};

/**
 * What the hidden search terms field holds: the seller's own text once they've edited it; otherwise ListAI's set
 * (after it rewrites the copy) plus searches added from the keyword chips, within Amazon's 249 bytes.
 */
export function termsTextOf(name: string, title: string, copyDone: boolean, facts?: { terms?: string; termsTake?: number }, added: string[] = []): string {
  if (facts?.terms !== undefined) return facts.terms;
  let text = copyDone ? searchTermsFor(name, title, facts?.termsTake ?? 0).text : "";
  for (const k of added) {
    if (termsCover(text, k)) continue;
    const next = text ? `${text} ${k}` : k;
    if (bytesOf(next) <= SEARCH_TERM_BYTES) text = next;
  }
  return text;
}
