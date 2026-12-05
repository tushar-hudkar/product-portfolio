/**
 * Flow B — data model and the listing score.
 *
 * Score = sum of seven parts, capped at 97 (the benchmark: there's always room to improve,
 * and compliance rules change). Each part only earns full points when its quality meets the benchmark.
 */
import type { Product } from "../core/data/listing";
import { catalog, colorOf, imagesFor, itemFor } from "./catalog";

export const CAP = 97;

export type FixId = "angle" | "retouch" | "title" | "lifestyle" | "video" | "infographic" | "aplus";
export type Quality = "ai" | "designer";
export type Tier = "basic" | "premium";

/** What a listing has. Counts, plus any points lost to quality below the benchmark. */
export type Assets = {
  angles: number;
  /** Product images retouched to the benchmark (1 point each, up to 2). */
  retouch: number;
  /** 0 none · 1 basic text · 2 covers search keywords */
  text: 0 | 1 | 2;
  lifestyle: number;
  video: number;
  infographic: number;
  aplus: "none" | Tier;
  loss: Partial<Record<FixId, { pts: number; why: string }>>;
};

/** The seven parts of the score, in the order sellers see them. */
export const parts: { id: FixId; label: string; max: number; rule: string }[] = [
  { id: "angle", label: "Product angles", max: 15, rule: "5 points per angle, up to 3 angles" },
  { id: "retouch", label: "Image retouching", max: 2, rule: "1 point per retouched product image, up to 2" },
  { id: "title", label: "Title & description", max: 10, rule: "5 for basic text, +5 when it covers search keywords" },
  { id: "lifestyle", label: "Lifestyle images", max: 15, rule: "10 for the first view, +5 for a second" },
  { id: "video", label: "Product video", max: 15, rule: "15 for a product video" },
  { id: "infographic", label: "Infographic", max: 15, rule: "15 for an infographic" },
  { id: "aplus", label: "A+ content", max: 25, rule: "Basic A+ 20, Premium A+ 25" },
];
export const fixOrder: FixId[] = parts.map((p) => p.id);
/**
 * Extras: more assets from our team once a listing's parts are at the benchmark. They don't change the score
 * (it's capped at the benchmark); they're for ads, A/B tests and seasons. Credits per item, like Pro touch.
 */
export type ExtraKind = "lifestyle" | "video" | "infographic";
export const extraKinds: { id: ExtraKind; label: string; unit: [string, string]; credits: number; max: number; hint: string }[] = [
  { id: "lifestyle", label: "More lifestyle images", unit: ["lifestyle image", "lifestyle images"], credits: 5, max: 6, hint: "New settings and models, in your brand's look" },
  { id: "video", label: "Another product video", unit: ["video cut", "video cuts"], credits: 20, max: 2, hint: "A different cut, e.g. 15 seconds for ads" },
  { id: "infographic", label: "Infographic variant", unit: ["infographic variant", "infographic variants"], credits: 15, max: 2, hint: "Same facts in a new layout, to A/B test" },
];
/** "2 lifestyle images and 1 video cut" */
export const extrasText = (items: Partial<Record<ExtraKind, number>>) => {
  const bits = extraKinds.filter((k) => (items[k.id] ?? 0) > 0).map((k) => `${items[k.id]} ${items[k.id] === 1 ? k.unit[0] : k.unit[1]}`);
  return bits.length < 2 ? bits.join("") : `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}`;
};
export const partLabel = (f: FixId) => parts.find((p) => p.id === f)?.label ?? f;
/** "Revision in progress · back by …" per part, for the score rows' waiting line. */
export const revisionWaits = (revising?: { f: FixId; due: string }[]) =>
  revising?.length ? (Object.fromEntries(revising.map((r) => [r.f, `Revision in progress · back by ${r.due}`])) as Partial<Record<FixId, string>>) : {};

/** Raw points for one part, before quality. */
function raw(a: Assets, f: FixId) {
  switch (f) {
    case "angle":
      return Math.min(15, a.angles * 5);
    case "retouch":
      return Math.min(2, a.retouch);
    case "title":
      return a.text * 5;
    case "lifestyle":
      return a.lifestyle === 0 ? 0 : a.lifestyle === 1 ? 10 : 15;
    case "video":
      return a.video ? 15 : 0;
    case "infographic":
      return a.infographic ? 15 : 0;
    case "aplus":
      return a.aplus === "premium" ? 25 : a.aplus === "basic" ? 20 : 0;
  }
}
export const partScore = (a: Assets, f: FixId) => Math.max(0, raw(a, f) - (a.loss[f]?.pts ?? 0));
export const scoreOf = (a: Assets) => Math.min(CAP, fixOrder.reduce((t, f) => t + partScore(a, f), 0));

/** What a fix does to a listing's assets. Generated output may land slightly under the benchmark. */
export function applyFix(a: Assets, f: FixId, tier: Tier = "basic", loss?: { pts: number; why: string }): Assets {
  const n = { ...a, loss: { ...a.loss } };
  delete n.loss[f];
  if (f === "angle") n.angles = Math.max(3, a.angles);
  if (f === "retouch") n.retouch = Math.max(a.retouch, Math.min(2, a.angles + a.lifestyle));
  if (f === "title") n.text = 2;
  // None yet: one ListAI run makes both views (to the 15-pt benchmark), like retouching does both images, so "Fix all"
  // finishes the part. With one already there it adds the second; at two (or below quality) it redoes them. (2026-12-05)
  if (f === "lifestyle") n.lifestyle = a.lifestyle === 0 ? 2 : a.lifestyle < 2 && !a.loss.lifestyle ? a.lifestyle + 1 : Math.max(1, a.lifestyle);
  // ListAI's lifestyle images come out retouched. Once a listing's photos have been retouched, the new ones count too,
  // so "ListAI has done all it can" stays true instead of "Retouch 1 more image" appearing after publishing. (2026-12-06)
  if (f === "lifestyle" && a.retouch > 0) n.retouch = Math.max(a.retouch, Math.min(2, a.angles + n.lifestyle));
  if (f === "video") n.video = Math.max(1, a.video);
  if (f === "infographic") n.infographic = Math.max(1, a.infographic);
  if (f === "aplus") n.aplus = a.aplus === "premium" ? "premium" : tier;
  if (loss) n.loss[f] = loss;
  return n;
}

/** Points a fix would add right now. */
export const gainOf = (a: Assets, f: FixId, tier: Tier = "basic") => scoreOf(applyFix(a, f, tier)) - scoreOf(a);

/** How many items a fix creates for this listing (drives credits). */
export function unitsOf(a: Assets, f: FixId) {
  if (f === "angle") return Math.max(1, 3 - a.angles);
  if (f === "retouch") return Math.max(1, 2 - a.retouch);
  if (f === "lifestyle") return a.lifestyle === 0 ? 2 : 1;
  return 1;
}

/** The recommendation, worded for where this listing is now. */
export function adviceFor(a: Assets, f: FixId, tier: Tier = "basic") {
  const gain = gainOf(a, f, tier);
  const q = a.loss[f];
  if (f === "angle") return a.angles >= 3 ? { label: "Reshoot angles to the benchmark", gain, why: q?.why } : { label: `Upload ${3 - a.angles === 1 ? "at least 1 more angle" : `${3 - a.angles} more angles`}`, gain };
  if (f === "retouch") return { label: a.retouch === 1 ? "Retouch 1 more product image" : "Retouch 2 product images", gain };
  if (f === "title") return a.text === 0 ? { label: "Write a title and description with keywords", gain } : a.text === 1 ? { label: "Improve title & description with keywords", gain } : { label: "Tighten the copy to the benchmark", gain, why: q?.why };
  if (f === "lifestyle") return a.lifestyle === 0 ? { label: "Add 2 lifestyle views", gain } : a.lifestyle === 1 && !q ? { label: "Add a second lifestyle view", gain } : { label: "Improve lifestyle image quality", gain, why: q?.why };
  if (f === "video") return a.video ? { label: "Improve video quality", gain, why: q?.why } : { label: "Add a product video", gain };
  if (f === "infographic") return a.infographic ? { label: "Improve the infographic", gain, why: q?.why } : { label: "Add an infographic", gain };
  return a.aplus === "none" ? { label: `Add A+ content (${tier === "premium" ? "Premium" : "Basic"})`, gain } : a.aplus === "basic" && !q ? { label: "Upgrade to Premium A+", gain } : { label: "Improve A+ modules", gain, why: q?.why };
}

/** A fix on a part that's below the benchmark redoes what's there (better quality) instead of adding a new item. */
const improveLabel: Partial<Record<FixId, string>> = {
  angle: "Reshoot angles to the benchmark",
  lifestyle: "Improve lifestyle image quality",
  video: "Improve video quality",
  infographic: "Improve the infographic",
  aplus: "Improve A+ modules",
};
const mixedLabel: Partial<Record<FixId, string>> = {
  lifestyle: "Generate or improve lifestyle views",
  infographic: "Create or improve infographics",
  aplus: "Build or improve A+ content",
};
/** What a run of fix `f` really does for these listings: "Improve …" when every one only gets an existing asset
 *  redone, the usual action when none does, and both words when it's a mix. */
export function actionFor(f: FixId, assets: Assets[]) {
  const redo = assets.filter((a) => a.loss[f]).length;
  if (redo && redo === assets.length) return improveLabel[f] ?? fixes[f].action;
  if (redo) return mixedLabel[f] ?? fixes[f].action;
  return fixes[f].action;
}

/** Credits per item, by who makes it. */
export const fixes: Record<FixId, { action: string; short: string; ai: number; designer: number; designerLabel: string; why: string }> = {
  angle: { action: "Add product angles", short: "angles", ai: 1, designer: 5, designerLabel: "Retoucher", why: "Shoppers want to see every side. Listings with fewer than 3 angles are skipped first." },
  retouch: { action: "Retouch product images", short: "retouching", ai: 1, designer: 2, designerLabel: "Retoucher", why: "Clean edges, true colour and no dust or creases make the product look as good as it is." },
  title: { action: "Rewrite title & description", short: "copy", ai: 1, designer: 3, designerLabel: "Copywriter", why: "Amazon ranks on keywords. Generic copy doesn't show up for what buyers type." },
  lifestyle: { action: "Generate lifestyle views", short: "lifestyle", ai: 1, designer: 5, designerLabel: "Designer", why: "Seeing the product in use helps shoppers judge size and fit." },
  video: { action: "Create a product video", short: "video", ai: 3, designer: 20, designerLabel: "Video editor", why: "Video answers questions photos can't and keeps shoppers on the page longer." },
  infographic: { action: "Create an infographic", short: "infographic", ai: 1, designer: 15, designerLabel: "Designer", why: "Key specs on the image answer questions before shoppers scroll." },
  aplus: { action: "Build A+ content", short: "A+", ai: 5, designer: 25, designerLabel: "Designer", why: "A+ modules lift conversion for brand-registered sellers and reduce returns." },
};
export const aplusCredits = { basic: { ai: 5, designer: 25 }, premium: { ai: 8, designer: 40 } };

/**
 * Credits pay for people, not for AI. Everything AI can make is free; credits are only used by
 * Pro touch (our in-house team), and the seller is always told before any are used.
 */
export const creditsFor = (a: Assets, f: FixId, q: Quality, tier: Tier = "basic") =>
  q === "ai" ? 0 : f === "aplus" ? aplusCredits[tier].designer : unitsOf(a, f) * fixes[f].designer;

/**
 * Product angles come only from the seller: photos they already have, or a new shoot with Do My Shoot.
 * AI never invents product views (Amazon requires images to show the actual product).
 */
export const isPhotoOnly = (f: FixId) => f === "angle";

/** Parts only our team makes: a product video, and Premium A+ (AI builds Basic A+ for free). */
// A Basic A+ that's below the benchmark can still be redone free by ListAI, so it isn't Pro-only until it meets the
// benchmark (then the only step up is Premium, by our team). Before, the breakdown hid the free redo that "ListAI can
// reach" already counted. (2026-12-06)
export const isProOnly = (a: Assets, f: FixId) => f === "video" || (f === "aplus" && a.aplus === "basic" && !a.loss.aplus);
/** The A+ tier a part's next step means: Premium only when that's the sole way up. */
export const nextTier = (a: Assets, f: FixId): Tier => (isProOnly(a, f) && f === "aplus" ? "premium" : "basic");

/** Pro touch explained once, wherever it's offered. */
export const proTouchWhat = "Our in-house retouchers, copywriters and video editors work on your listing by hand. Always delivered at the benchmark within 48 hours, and you review it before it goes live.";

/** Deterministic hash so every product gets the same assets on every render. */
const h = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const reasons: Record<FixId, string> = {
  angle: "Main image background isn't pure white",
  retouch: "Colour doesn't match the product",
  title: "Title runs past 150 characters on mobile",
  lifestyle: "Low resolution: under 1,000 px",
  video: "Video is shorter than 15 seconds",
  infographic: "Text is too small to read on mobile",
  aplus: "Two modules reuse the same image",
};

/** AI output occasionally lands just under the benchmark on the first try; regenerating fixes it. Experts always hit it. */
export function genLoss(index: number, variant: number, f: FixId, q: Quality) {
  // Seller photos (angles) are checked and retouched by AI on upload, so they land at the benchmark.
  if (q === "designer" || f === "angle" || f === "title" || f === "retouch" || variant > 0 || h(index, fixOrder.indexOf(f) + 11) > 0.14) return undefined;
  return { pts: 2, why: reasons[f] };
}

/** Work out what a listing already has from its score: build up parts until it fits. */
export function assetsFor(p: Product, index: number): Assets {
  const a: Assets = { angles: 0, retouch: 0, text: 0, lifestyle: 0, video: 0, infographic: 0, aplus: "none", loss: {} };
  if (p.hero) return { ...a, angles: 2, text: 1 };
  const target = Math.min(CAP, p.score);
  a.angles = target >= 10 ? 2 : 1;
  a.text = target >= 15 || (a.angles === 1 && target >= 10) ? 1 : 0;
  const steps = ([
    { f: "infographic", apply: (x) => (x.infographic = 1) },
    { f: "lifestyle", apply: (x) => (x.lifestyle = 1) },
    { f: "title", apply: (x) => (x.text = 2) },
    { f: "angle", apply: (x) => (x.angles = 3) },
    { f: "retouch", apply: (x) => (x.retouch = 2) },
    { f: "video", apply: (x) => (x.video = 1) },
    { f: "aplus", apply: (x) => (x.aplus = "basic") },
    { f: "lifestyle", apply: (x) => (x.lifestyle = 2) },
    { f: "aplus", apply: (x) => (x.aplus = "premium") },
  ] as { f: FixId; apply: (x: Assets) => void }[]).sort((x, y) => h(index, fixOrder.indexOf(x.f) + 1) - h(index, fixOrder.indexOf(y.f) + 1));
  for (const st of steps) {
    const trial = { ...a, loss: {} };
    st.apply(trial);
    if (scoreOf(trial) <= target && scoreOf(trial) > scoreOf(a)) st.apply(a);
  }
  // Some existing assets fall short of the benchmark.
  const have = fixOrder.filter((f) => partScore(a, f) > 0 && f !== "title" && f !== "retouch");
  if (have.length > 2 && h(index, 21) < 0.35) {
    const f = have[Math.floor(h(index, 22) * have.length)];
    a.loss[f] = { pts: f === "angle" ? 3 : 4, why: reasons[f] };
  }
  return a;
}

/** Fixes that would add points to this listing. */
export const issuesOf = (a: Assets) => fixOrder.filter((f) => gainOf(a, f) > 0);

export const emptyAssets: Assets = { angles: 0, retouch: 0, text: 0, lifestyle: 0, video: 0, infographic: 0, aplus: "none", loss: {} };

/* ── Content (apparel, from the Maayka catalogue) ── */

export const baseName = (name: string) => name.split(" · ")[0];

const forWhom: Record<string, string> = { Men: "Men", Women: "Women", Kids: "Kids" };
/** Lower-case only the first letter, so proper nouns ("European linen", "Banarasi") keep their capitals. */
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** `take` is a regenerated version: same facts and keywords, different wording. */
/** Amazon titles lead with the brand, so they follow the listing's brand ("Maayka Feet Women's …"). */
export function titlesFor(p: Product, index: number, take = 0, brand = kitOf(brandForName(p.name)).name) {
  void index;
  const c = itemFor(p.name);
  const color = colorOf(p.name);
  const who = c.audience === "Kids" ? "Kids'" : `${c.audience}'s`;
  const base = baseName(p.name);
  const takes = [
    `${brand} ${who} ${base} – ${c.fabric}, ${c.fit}, for ${lc(c.occasion)}, ${color}`,
    `${brand} ${who} ${base} in ${color} – ${c.fit}, ${lc(c.fabric)}, made for ${lc(c.occasion)}`,
    `${who} ${base} by ${brand} – ${c.fabric}, ${lc(c.fit)}, ${color}, for ${lc(c.occasion)}`,
  ];
  return {
    before: `${base} for ${forWhom[c.audience]}`,
    after: takes[take % takes.length],
  };
}

export function descriptionsFor(p: Product, take = 0) {
  const c = itemFor(p.name);
  const n = baseName(p.name).toLowerCase().replace("banarasi", "Banarasi").replace("oxford", "Oxford");
  const takes = [
    `Cut from ${lc(c.fabric)} with a ${lc(c.fit)}, this ${n} stays comfortable from morning to evening. Made with Maayka's artisan partners and easy to look after: ${lc(c.care)}.`,
    `A ${lc(c.fit)} and ${lc(c.fabric)} make this ${n} easy to wear all day, for ${lc(c.occasion)} and beyond. Made with Maayka's artisan partners. Care: ${lc(c.care)}.`,
    `Made with Maayka's artisan partners, this ${n} pairs ${lc(c.fabric)} with a ${lc(c.fit)} that keeps its shape wear after wear. Easy care: ${lc(c.care)}.`,
  ];
  return {
    before: `Good quality ${n} for daily wear.`,
    after: takes[take % takes.length],
  };
}

/** Quick AI edits for copy (prototype: simple, predictable rewrites of the current text). */
export function editCopy(text: string, how: string, keywords: string[] = []): string {
  if (how === "Shorter") {
    const cut = text.split(/(?<=[.–,])\s/).slice(0, text.includes(".") ? 2 : 2).join(" ").replace(/[,–]\s*$/, "");
    return cut.length < text.length ? cut : text.slice(0, Math.max(40, Math.round(text.length * 0.7))).replace(/\s\S*$/, "");
  }
  if (how === "Add a missing keyword") {
    const miss = keywords.find((k) => !coversKeyword(text, k));
    return miss ? `${text}, ${miss}` : text;
  }
  if (how === "Warmer tone") return `Made to feel as good as it looks. ${text}`;
  if (how === "More on fabric") return `${text} The fabric is chosen to feel soft from the first wear.`;
  if (how === "Lead with the product") {
    // "Maayka Feet Women's Slides – …" → "Women's Slides by Maayka Feet – …"
    const m = /^(Maayka(?: Apparel| Feet| Home)?)\s+(.*)$/.exec(text);
    return m ? m[2].replace(/ – /, ` by ${m[1]} – `) : text;
  }
  return text;
}

/**
 * Whether a title covers a search keyword: every word of the keyword appears in it, ignoring case,
 * hyphens, apostrophes and plurals ("Women's Crew-neck T-shirt" covers "crew neck t shirt women").
 */
export function coversKeyword(text: string, keyword: string) {
  const words = (s: string) => s.toLowerCase().replace(/['’]s\b/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  const have = new Set(words(text).flatMap((w) => [w, w.replace(/s$/, "")]));
  return words(keyword).every((w) => have.has(w) || have.has(w.replace(/s$/, "")));
}

/**
 * Searches shoppers use for this product (Amazon search data). Searches that contradict the product's
 * facts are left out: a real search that brings the wrong shoppers means returns, not sales.
 */
export function keywordsFor(p: Product) {
  const c = itemFor(p.name);
  return c.keywords.filter((k) => !misleads(k, c));
}
/** Searches left out because they don't match the product, with the reason. */
export function droppedKeywordsFor(p: Product) {
  const c = itemFor(p.name);
  return c.keywords.filter((k) => misleads(k, c)).map((k) => ({ k, why: misleads(k, c) as string }));
}
function misleads(k: string, c: { fabric: string; occasion: string }): string | false {
  const facts = `${c.fabric} ${c.occasion}`.toLowerCase();
  if (/\bwinter\b/.test(k) && !/wool|fleece|thermal|winter|quilted|puffer|padded/.test(facts)) return `it's ${c.fabric.toLowerCase()}, made for ${c.occasion.toLowerCase()}, not winter`;
  if (/\bsummer\b/.test(k) && /winter|wool|fleece|thermal/.test(facts)) return "it's made for cold weather";
  return false;
}

/** Fit a search into the title (prototype: appended as a short phrase). */
export function addKeywordToTitle(title: string, k: string) {
  return `${title.replace(/[,\s]+$/, "")}, ${k}`;
}
/** Take a search out of the title. Returns null when it's part of the product's name and can't come out without renaming it. */
export function removeKeywordFromTitle(title: string, k: string): string | null {
  const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const next = title.replace(new RegExp(`,?\\s*${esc}\\b`, "i"), "").replace(/\s{2,}/g, " ").trim();
  return coversKeyword(next, k) ? null : next;
}

/** Amazon's five "About this item" bullet points, in the brand's voice. Facts only: no claims that need proof. */
/** `take` is a regenerated version: same facts, new lead-ins. */
export function bulletsFor(p: Product, take = 0) {
  const base = baseBullets(p);
  if (!take) return base;
  const leads = [
    ["Fabric that feels good", "Feels as good as it looks", "Soft where it matters"],
    ["The right fit", "A fit you can count on", "Sized to fit"],
    ["Made to carry it all", "Room for your day", "Carries everything"],
    ["Thoughtful details", "Small details, done right", "Finished with care"],
    ["Easy care", "Simple to look after", "Low-fuss care"],
    ["All-day comfort", "Comfortable from first wear", "Made for long days"],
  ];
  return base.map((b) => {
    const i = b.indexOf(":");
    if (i < 0) return b;
    const row = leads.find((r) => r[0] === b.slice(0, i));
    return row ? `${row[take % row.length]}${b.slice(i)}` : b;
  });
}

/** Words Amazon treats as claims that need proof (a lab test or certificate). Flagged when a seller types them. */
export const claimWords = ["anti-bacterial", "antibacterial", "anti-microbial", "antimicrobial", "uv protection", "hypoallergenic", "organic", "eco-friendly"];

/** Quick AI edits for all bullet points at once. */
export function editBullets(bullets: string[], how: string, keywords: string[] = []): string[] {
  if (how === "Shorter") return bullets.map((b) => b.replace(/(\.[^.]*)\.$/, ".").replace(/\s+See the size chart for measurements\./, ""));
  if (how === "Add a missing keyword") {
    const miss = keywords.find((k) => !bullets.some((b) => coversKeyword(b, k)));
    if (!miss) return bullets;
    const n = [...bullets];
    const i = Math.min(2, n.length - 1);
    n[i] = `${n[i].replace(/\.$/, "")}, a ${miss}.`;
    return n;
  }
  if (how === "Lead with benefits") return bullets.map((b) => (b.includes(":") ? b : `Made to last: ${b}`));
  return bullets;
}

function baseBullets(p: Product) {
  const c = itemFor(p.name);
  const color = lc(colorOf(p.name));
  const f = c.features.map(lc);
  if (c.kind === "bag")
    return [
      `Made to carry it all: ${lc(c.fabric)} that keeps its shape.`,
      `Size: ${c.fit}. ${c.features.slice(1, 3).join(", ")}.`,
      `Made for ${lc(c.occasion)}: ${f[0]} with a polished finish.`,
      `Thoughtful details: ${f.slice(3).join(", ") || f[1]}.`,
      `Easy care: ${lc(c.care)}. Colour: ${color}.`,
    ];
  if (c.kind === "shoes")
    return [
      `All-day comfort: ${f[2] ?? f[1]} on a ${lc(c.fit)}.`,
      `Upper: ${lc(c.fabric)}. ${c.features[0]}.`,
      `Made for ${lc(c.occasion)}.`,
      `True to size: ${c.sizes}. See the size chart for measurements.`,
      `Easy care: ${lc(c.care)}. Colour: ${color}.`,
    ];
  return [
    `Fabric that feels good: ${lc(c.fabric)}, ${fabricBenefit(c.fabric)}.`,
    `The right fit: ${lc(c.fit)}, true to size (${c.sizes}). See the size chart for measurements.`,
    `Made for ${lc(c.occasion)}: ${f.slice(0, 2).join(", ")}.`,
    `Thoughtful details: ${f.slice(2, 4).join(", ")}.`,
    `Easy care: ${lc(c.care)}. Colour: ${color}.`,
  ];
}

/** Only say what the fabric really does: faux leather or satin aren't "breathable". */
function fabricBenefit(fabric: string) {
  const f = fabric.toLowerCase();
  if (/suede/.test(f)) return "soft with a brushed finish";
  if (/leather|\bpu\b/.test(f)) return "soft with a smooth finish";
  if (/satin/.test(f)) return "smooth with a soft sheen";
  if (/stretch|crepe|lace|suiting/.test(f)) return "moves with you and keeps its shape";
  if (/cotton|viscose|voile|linen/.test(f)) return "breathable and gentle on skin";
  return "comfortable all day";
}

export const thinBullets = ["Good quality product", "Comfortable to wear", "Stylish design"];

/* ── Images ───────────────────────────────────── */

export type Img = {
  key: string;
  kind: "main" | "angle" | "lifestyle" | "infographic" | "video";
  src: string;
  flip?: boolean;
  /** A close-up crop of the same photo (fabric detail). */
  zoom?: boolean;
  /** Show the whole image on white (product shots, infographics) instead of cropping to fill. */
  contain?: boolean;
  /** A finished infographic image, not one drawn over a photo. */
  real?: boolean;
  /** A tighter framing of a real photo, used as a detail or close-up view. */
  crop?: { x: number; y: number; s: number };
  /** An asset the product set doesn't contain: shown as created, never faked. */
  made?: string;
  layout?: number;
  generated?: boolean;
  title?: string;
  features?: string[];
  /** Exact words for a drawn infographic (typed by the seller or read from their original). */
  copy?: { headline: string; callouts: { title: string; line: string }[] };
};

/** The gallery a set of assets produces. Anything beyond what the listing started with is marked as new. */
export function galleryOf(a: Assets, start: Assets, index: number, variant = 0, name = catalog[index % catalog.length].name, regen: Partial<Record<FixId, number>> = {}): Img[] {
  const set = imagesFor(itemFor(name));
  const out: Img[] = [];
  const v = index + variant;
  for (let i = 0; i < Math.min(a.angles, 3); i++) {
    const sh = set.angles[i];
    out.push({ key: i === 0 ? "main" : `angle-${i}`, kind: i === 0 ? "main" : "angle", src: sh.src, crop: sh.crop, made: sh.made, contain: true, generated: i >= start.angles });
  }
  for (let i = 0; i < Math.min(a.lifestyle, 2); i++) {
    const sh = set.lifestyle[i];
    // A regenerated lifestyle view is a new take: shown mirrored so the change is visible.
    const r = i >= start.lifestyle ? (regen.lifestyle ?? 0) : 0;
    out.push({ key: `life-${i}`, kind: "lifestyle", src: sh.src, crop: sh.crop, made: sh.made, flip: r % 2 === 1, generated: i >= start.lifestyle });
  }
  if (a.infographic) out.push({ key: "info", kind: "infographic", src: set.features ?? set.main, layout: (start.infographic ? index : v + (regen.infographic ?? 0)) % 4, generated: !start.infographic, real: !!set.features, contain: true, title: itemFor(name).short, features: itemFor(name).features });
  if (a.video) out.push({ key: "video", kind: "video", src: set.lifestyle[0].src, crop: set.lifestyle[0].crop, made: set.lifestyle[0].made, generated: !start.video });
  return out;
}

export type BrandKit = {
  id: string;
  name: string;
  colors: string[];
  tone: string;
  /** The brand family it belongs to: shares the parent's logo and typography, keeps its own colours and voice. */
  parent?: string;
  /** What it sells, in a few words. */
  covers: string;
  /** How ListAI names what this brand sells, for "This looks like …". */
  noun?: string;
};

/**
 * Maayka is the seller (one Seller Central account) and the parent of a brand family. Amazon itself has no
 * parent and sub-brand structure: each sub-brand is its own Brand Registry entry. The family is a ListAI idea,
 * so the sub-brands share a logo and type but write and look different. The parent isn't a listing brand.
 */
export const brandKits: BrandKit[] = [
  { id: "maayka", name: "Maayka", colors: ["#3a2a1f", "#c8a27a", "#f4ede4"], tone: "Warm, crafted, quietly premium", covers: "Shared logo and typography" },
  { id: "apparel", name: "Maayka Apparel", parent: "maayka", colors: ["#3a2a1f", "#c8a27a", "#f4ede4"], tone: "Warm and editorial", covers: "Clothing and bags", noun: "clothing or a bag" },
  { id: "feet", name: "Maayka Feet", parent: "maayka", colors: ["#1f3b38", "#6fae9c", "#eef5f1"], tone: "Light, active, comfort-first", covers: "Footwear", noun: "footwear" },
  // Set up in ListAI, nothing on Amazon yet: shows that a brand can exist before it has listings.
  { id: "home", name: "Maayka Home", parent: "maayka", colors: ["#3d3a2a", "#b8a96a", "#f5f2e6"], tone: "Calm and natural", covers: "No listings yet" },
];

/** Brands a listing can be tied to (the parent is a family, not a brand on Amazon). */
export const listingBrands = brandKits.filter((k) => k.parent);
export const kitOf = (id: string) => brandKits.find((k) => k.id === id) ?? listingBrands[0];
/** The brand a product belongs with, judged from what it is: footwear goes to Maayka Feet, everything else to Maayka Apparel. */
export const brandForName = (name: string) => (itemFor(name).kind === "shoes" ? "feet" : "apparel");
/** Story beat: on Seller Central these flip-flops were tied to Maayka Apparel by mistake. ListAI spots it on import. */
export const MISBRANDED = "p18";

/* ── Product details (attributes) ─────────────── */

export function detailsFor(p: Product, index: number) {
  void index;
  const c = itemFor(p.name);
  return [
    { k: c.kind === "shoes" ? "Upper" : "Material", v: c.fabric, had: true },
    { k: "Colour", v: colorOf(p.name), had: true },
    { k: c.kind === "bag" ? "Dimensions" : c.kind === "shoes" ? "Heel" : "Fit", v: c.fit, had: false },
    { k: c.kind === "bag" ? "Size" : "Size range", v: c.sizes, had: false },
    { k: "Care", v: c.care, had: false },
    { k: "Country of origin", v: "India", had: false },
  ];
}

/* ── Category detection ───────────────────────── */

export type Category = { main: string; sub: string; confidence: number; alt?: string; altMain?: string };

/** The AI's guess at Amazon's browse node. Palazzos sit between western trousers and ethnic bottoms, so it asks. */
export function categoryFor(name: string, index: number): Category {
  const c = itemFor(name);
  if (c.alt) return { main: c.audience, sub: c.sub, confidence: 64, alt: c.alt, altMain: c.audience };
  return { main: c.audience, sub: c.sub, confidence: 88 + Math.floor(h(index, 9) * 11) };
}

export const allCategories = [...new Set(catalog.map((c) => `${c.audience} › ${c.sub}`))];
/** Amazon categories the seller can pick from when changing one (a short, realistic slice of the browse tree). */
export const pickCategories = [
  ...new Set([
    ...allCategories,
    "Women › Tops", "Women › Skirts", "Women › Jeans", "Women › Jumpsuits", "Women › Kurtas", "Women › Sarees",
    "Men › T-shirts", "Men › Trousers", "Men › Jackets", "Men › Kurtas",
    "Kids › Dresses", "Kids › T-shirts", "Kids › Shorts",
  ]),
].sort();

/* ── Listings that arrive after the first import ─ */

const mk = (id: string, name: string, score: number, asin = ""): Product => ({
  id,
  name,
  asin,
  date: "Nov 22, 2026",
  score,
  highInventory: false,
  status: "idle",
});

export type PoolKind = "new" | "inactive" | "draft";

/** Listings on Seller Central that Dresma hasn't imported yet: new colours of products already in the catalogue. */
export const sellerCentralPool: { p: Product; kind: PoolKind }[] = [
  { kind: "new", p: mk("sc1", "Satin Mini Dress · Black", 25, "B0SMBLK221") },
  { kind: "new", p: mk("sc2", "Relaxed Crew-neck T-shirt · White", 40, "B0RCWHT477") },
  { kind: "new", p: mk("sc3", "Structured Tote Bag · Black", 15, "B0STBLK209") },
  { kind: "new", p: mk("sc4", "Floral Print Party Dress · Lilac", 30, "B0FPLIL744") },
  { kind: "new", p: mk("sc5", "Button-down Oxford Shirt · Navy", 55, "B0BONVY512") },
  { kind: "new", p: mk("sc6", "Organic Cotton Bodysuit · Sage", 10, "B0OCSGE068") },
  { kind: "inactive", p: mk("sc7", "Tailored Single-button Blazer · Black", 20, "B0TSBLK330") },
  { kind: "inactive", p: mk("sc8", "Embellished Block-heel Slides · Silver", 35, "B0EBSLV551") },
  { kind: "inactive", p: mk("sc9", "Distressed Denim Shorts · Mid wash", 15, "B0DDMID883") },
  { kind: "draft", p: mk("sc10", "Belted Shirt Dress · Olive", 10) },
  { kind: "draft", p: mk("sc11", "Ruched Shoulder Bag · Grey", 20) },
  { kind: "draft", p: mk("sc12", "Crochet Knit Vest · Cream", 15) },
];

export const poolLabel: Record<PoolKind, string> = {
  new: "New since last import",
  inactive: "Inactive on Amazon",
  draft: "Draft on Seller Central",
};

/** A product created from the seller's own photos: the AI has written the content, images are still thin. */
export const uploadedProduct = mk("up1", "Relaxed Crew-neck T-shirt · Sage", 30);
/** From 3 photos: 2 angles + 1 lifestyle, and AI-written copy with keywords. */
export const uploadedAssets: Assets = { ...emptyAssets, angles: 2, text: 2, lifestyle: 1 };

const csvColors = ["Black", "Olive", "Indigo", "Coral", "Grey", "Maroon"];

/** Rows in the sample spreadsheet for bulk upload: new colours across the range. */
export const csvRows = Array.from({ length: 24 }, (_, i) => ({
  sku: `MYK-${3001 + i}`,
  name: `${catalog[i].name} · ${csvColors[i % csvColors.length]}`,
  problem: i === 4 ? "Main image missing" : i === 9 ? "Main image missing" : i === 15 ? "Price missing" : null,
}));

export const csvProduct = (i: number) => mk(`csv${i + 1}`, csvRows[i].name, [15, 25, 10, 30, 20, 35][i % 6]);
