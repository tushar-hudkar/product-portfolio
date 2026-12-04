/**
 * Insights data: one consistent model per listing, so every number adds up.
 *   revenue = units × price · conversion (Unit Session Percentage) = units ÷ sessions
 *   days of stock = stock ÷ daily units · the catalogue's totals are the sum of its live listings.
 * Conversion and traffic follow the score shoppers saw during the window (better listings convert better).
 * Illustrative but deterministic per listing: the same listing always shows the same numbers.
 * Sources follow what a seller could really connect: Seller Central reports (sales, traffic, stock, fees),
 * Brand Analytics for brand-registered sellers (Search Query Performance, search volume), public prices only.
 */
import { itemFor, type Kind } from "./catalog";
import { offerFor } from "./facts";

const h = (n: number, salt: number) => {
  const x = Math.sin((n + 1) * 7919 + salt * 104729) * 43758.5453;
  return x - Math.floor(x);
};
export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const num = (n: number) => Math.round(n).toLocaleString("en-IN");

/** Today in the prototype, and the windows the numbers cover. */
export const TODAY = "Nov 30, 2026";
export const WINDOW = "Oct 31 – Nov 29";
export const PREV_WINDOW = "Oct 1 – Oct 30";
export const DATA_UP_TO = "Nov 29";

export type Period = { sessions: number; units: number; revenue: number; conversion: number };

export type ListingInsights = {
  now: Period;
  prev: Period;
  price: number;
  mrp: number;
  stock: number;
  fulfilment: string;
  buyBox: number;
  rank: number;
  sub: string;
  daily: number;
  /** Stock-out estimate as a range of days; null when nothing sells. */
  stockOut: [number, number] | null;
  fees: { referral: number; referralPct: number; fulfilment: number; fulfilmentLabel: string; closing: number; total: number };
  pack: { dims: string; grams: number };
  queries: { q: string; volume: number; clickShare: number; purchaseShare: number; inTitle: boolean }[];
  rating: number;
  reviews: number;
  themes: { text: string; mentions: number; good: boolean; fix?: string }[];
  season: { query: string; months: number[]; nowIdx: number; rise: [number, number] };
  market: { low: number; high: number; position: "below" | "within" | "above" };
};

const period = (sessions: number, conversion: number, price: number): Period => {
  const units = Math.round((sessions * conversion) / 100);
  return { sessions, units, revenue: units * price, conversion: sessions ? (units / sessions) * 100 : 0 };
};

/** Search interest by month (Jan–Dec, 100 = the year's average), shaped by India's seasons: festive Oct–Nov,
 * weddings Nov–Feb, summer Mar–Jun, school in June. */
const seasons: Record<string, number[]> = {
  warm: [70, 75, 105, 130, 140, 130, 95, 85, 85, 90, 85, 70], // shorts, tees, flip-flops, sandals
  festive: [95, 90, 80, 75, 75, 75, 80, 85, 105, 140, 150, 130], // dresses, heels, tunics, bags
  cold: [140, 110, 75, 60, 55, 55, 60, 70, 85, 105, 135, 150], // jackets, blazers, sweaters
  kids: [85, 80, 85, 90, 95, 125, 90, 85, 95, 130, 125, 95], // school in June, festive in Oct–Nov
  steady: [95, 95, 100, 100, 100, 95, 95, 100, 100, 110, 110, 100],
};
const seasonOf = (sub: string, kind: Kind, audience: string) => {
  if (audience === "Kids") return seasons.kids;
  if (/Jackets|Blazers|Sweaters/.test(sub)) return seasons.cold;
  if (/Shorts|T-shirts|Sandals/.test(sub)) return seasons.warm;
  if (/Dresses|Heels|Tunics|Bodysuits/.test(sub) || kind === "bag") return seasons.festive;
  return seasons.steady;
};
/** Categories sharing a season still differ a little (a few points either way), stable per category. */
const subShift = (sub: string) => {
  let x = 0;
  for (const ch of sub) x = (x * 31 + ch.charCodeAt(0)) % 997;
  return (x % 9) - 4;
};
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** November: the next 60 days are December and January. */
const NOW = 10;

const themesFor: Record<Kind, { text: string; good: boolean; share: number; fix?: string }[]> = {
  bag: [
    { text: "Looks premium for the price", good: true, share: 0.34 },
    { text: "Roomy enough for daily use", good: true, share: 0.21 },
    { text: "Unsure about the strap length", good: false, share: 0.09, fix: "Add the strap drop length to the bullet points" },
    { text: "Colour darker than the photos", good: false, share: 0.06, fix: "Retouch the product images for true colour" },
  ],
  apparel: [
    { text: "Soft, comfortable fabric", good: true, share: 0.31 },
    { text: "Fits as expected", good: true, share: 0.18 },
    { text: "Runs a size small", good: false, share: 0.1, fix: "Add a size chart image to the gallery" },
    { text: "Colour differs from the photos", good: false, share: 0.05, fix: "Retouch the product images for true colour" },
  ],
  shoes: [
    { text: "Comfortable for long wear", good: true, share: 0.29 },
    { text: "Looks just like the photos", good: true, share: 0.2 },
    { text: "Runs narrow", good: false, share: 0.08, fix: "Add a size & fit guide image" },
    { text: "Heel height not mentioned", good: false, share: 0.06, fix: "Add heel height to the product details" },
  ],
};

/**
 * One listing's insights. `start` is the score shoppers saw over both 30-day windows: in the prototype every ListAI
 * change is published today, so none of it is in the data yet (the comparison comes 14 days after publishing).
 * `title` decides which search terms the title already covers.
 */
export function insightsFor(name: string, index: number, start: number, title: string, highInventory = false): ListingInsights {
  const c = itemFor(name);
  const offer = offerFor(name, index, highInventory);
  const price = +offer.price.replace(/[^\d]/g, "");
  const mrp = +offer.mrp.replace(/[^\d]/g, "");

  // Traffic: category demand × how well the listing shows in search (better listings rank higher)
  const demand = 900 + h(index, 1) * 3600;
  const reach = (s: number) => 0.7 + (0.6 * s) / 97;
  // Conversion follows the score shoppers see: 2.5% for an empty listing up to ~8.5% at the benchmark
  const conv = (s: number) => 2.5 + (s / 97) * 6 + (h(index, 2) - 0.5);
  const now = period(Math.round(demand * reach(start)), conv(start), price);
  const prev = period(Math.round(demand * reach(start) * (0.86 + h(index, 3) * 0.24)), conv(start) * (0.92 + h(index, 4) * 0.12), price);

  const daily = now.units / 30;
  // Stock as days of cover: most listings carry 3–12 weeks; high-inventory ones 2–5 months; a few run low
  const cover = highInventory ? 60 + h(index, 5) * 90 : h(index, 5) < 0.18 ? 8 + h(index, 7) * 10 : 24 + h(index, 7) * 60;
  const stock = Math.max(3, Math.round(daily * cover));
  const days = daily > 0 ? stock / daily : 0;
  const stockOut: [number, number] | null = daily > 0 ? [Math.max(1, Math.floor(days * 0.85)), Math.max(2, Math.ceil(days * 1.15))] : null;

  // Fees: an estimate from Amazon.in's published structure (referral %, weight-based fulfilment, closing fee)
  const grams = c.kind === "bag" ? 620 : c.kind === "shoes" ? 720 : c.audience === "Kids" ? 220 : 380;
  const v = Math.round(h(index, 8) * 4);
  const referralPct = c.kind === "bag" ? 15 : c.kind === "shoes" ? 16 : 17;
  const referral = Math.round((price * referralPct) / 100);
  // FBA charges by weight; seller-shipped orders pay Easy Ship's shipping fee instead
  const fba = offer.fulfilment === "Fulfilled by Amazon";
  const fulfilment = fba ? (grams + v * 30 > 500 ? 112 : 78) : grams + v * 30 > 500 ? 86 : 65;
  const closing = price > 1000 ? 61 : 30;

  const reviews = 40 + Math.round(h(index, 11) * 1800);
  const withText = Math.round(reviews * 0.22);
  const t = title.toLowerCase();

  const curve = seasonOf(c.sub, c.kind, c.audience);
  const pct = seasonAhead(c.sub, c.kind, c.audience)[0] + 5;

  const low = Math.round(price * (0.62 + h(index, 14) * 0.1) / 100) * 100;
  const high = Math.round(price * (1.18 + h(index, 15) * 0.25) / 100) * 100;

  return {
    now,
    prev,
    price,
    mrp,
    stock,
    fulfilment: offer.fulfilment,
    buyBox: Math.round(96 + h(index, 6) * 4),
    // More sales, better rank: a rough inverse, per sub-category
    rank: Math.round(180000 / (now.units + 6) / 10) * 10 + Math.round(h(index, 12) * 40),
    sub: c.sub,
    daily,
    stockOut,
    fees: { referral, referralPct, fulfilment, fulfilmentLabel: fba ? "FBA fee" : "Easy Ship fee", closing, total: referral + fulfilment + closing },
    pack: { dims: `${(c.kind === "bag" ? 36 : c.kind === "shoes" ? 32 : c.audience === "Kids" ? 26 : 32) + v} × ${(c.kind === "bag" ? 28 : c.kind === "shoes" ? 20 : c.audience === "Kids" ? 20 : 26) + v} × ${c.kind === "bag" || c.kind === "shoes" ? 12 : c.audience === "Kids" ? 3 : 4} cm`, grams: grams + v * 30 },
    queries: c.keywords.slice(0, 4).map((q, i) => {
      const clickShare = +(1.2 + h(index, 20 + i) * 6).toFixed(1);
      return {
        q,
        // The first keyword is the head term; longer-tail ones are searched less
        volume: Math.round(((18000 + h(index, 30) * 42000) * [1, 0.62, 0.41, 0.28][i] * (0.9 + h(index, 31 + i) * 0.2)) / 100) * 100,
        clickShare,
        // Purchase share tracks click share, higher when the listing converts better than ~5.5%
        purchaseShare: +(clickShare * (now.conversion / 5.5)).toFixed(1),
        inTitle: q.split(" ").every((w) => t.includes(w)),
      };
    }),
    rating: Math.round((3.8 + h(index, 10) * 0.8) * 10) / 10,
    reviews,
    themes: themesFor[c.kind].map((x) => ({ text: x.text, good: x.good, fix: x.fix, mentions: Math.max(1, Math.round(withText * x.share)) })),
    season: { query: c.keywords[0], months: curve, nowIdx: NOW, rise: [pct - 5, pct + 5] },
    market: { low, high, position: price < low ? "below" : price > high ? "above" : "within" },
  };
}

/** Change against the previous 30 days, in %. */
export const change = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);

/** Season ahead for a category: the change in searches over the next 60 days against now, as a range. */
export const seasonAhead = (sub: string, kind: Kind, audience: string): [number, number] => {
  const curve = seasonOf(sub, kind, audience);
  const pct = Math.round((((curve[11] + curve[0]) / 2) / curve[NOW] - 1) * 100) + subShift(sub);
  return [pct - 5, pct + 5];
};
