"use client";

/**
 * Edit an infographic's words (2026-12-01). An infographic is two things: a design and exact words. The design is
 * changed with "Edit with ListAI" (a prompt); the words are typed here, because image models misspell text and the
 * words (sizes, materials, claims) must be exact and match the listing. ListAI then re-renders the image with exactly
 * these words, letter for letter. Same checks as bullet points: length, words Amazon bans, claims that need proof.
 */
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button, cx } from "../marketplace/components/ui";
import { Drawer } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { itemFor, type CatalogItem } from "./catalog";
import { claimWords } from "./data";
import { bannedTitleWords } from "./rejections";
import { useFlow } from "./store";

export type Callout = { title: string; line: string };
export type InfographicText = { headline: string; callouts: Callout[] };

const HEADLINE_MAX = 30;
const TITLE_MAX = 28;
const LINE_MAX = 60;
const CALLOUTS = 6;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line under a feature, saying what it does for the shopper; facts come from the listing (heel, fabric…). */
function lineFor(feature: string, c: CatalogItem): string {
  const f = feature.toLowerCase();
  const stiletto = /stiletto/i.test(c.fit);
  const rules: [RegExp, string][] = [
    [/collar|neck|lapel/, f.includes("envelope") ? "Slips on easily over the head" : "A clean, flattering frame"],
    [/heel/, stiletto ? `${cap(c.fit)} for an elegant lift` : `${cap(c.fit)}, steady to walk in`],
    [/toe/, "A sleek shape that lengthens the leg"],
    [/cushion|insole|footbed/, "Soft insole for all-day comfort"],
    [/slip-on/, "Easy on, easy off"],
    [/slip/, "Grips on smooth floors"],
    [/handle/, "Comfortable to carry, built to last"],
    [/strap|buckle/, "Holds securely and adjusts to fit"],
    [/laptop/, "Room for a laptop and daily essentials"],
    [/spacious/, "Fits daily essentials"],
    [/pocket/, "Room for phone and keys"],
    [/zip|button|snap|fly/, "Quick, secure fastening"],
    [/shoulder/, "A relaxed, easy drape"],
    [/sleeve/, "Easy movement, light on the arms"],
    [/lined/, "Fully lined, no see-through"],
    [/twirl/, "Made to twirl in"],
    [/waist|tie|belt|peplum/, "Shapes the waist for a defined fit"],
    [/stretch/, "Stretches to move with them"],
    [/print|embroider|rhinestone|lace|ruched|distressed|textured|washed|open-knit/, `Adds detail for ${c.occasion.toLowerCase()}`],
    [/leather|vegan|pu\b/, `${cap(c.fabric)}, easy to care for`],
    [/lightweight/, c.kind === "bag" ? "Light to carry all day" : `${cap(c.fabric)}, comfortable all day`],
    [/breathable|soft|gentle/, `${cap(c.fabric)}, comfortable all day`],
    [/length|cropped|knee|mini|hem|skirt/, "A proportion that flatters"],
    [/fit|layering|sleeveless/, `${cap(c.fit)}, made for ${c.occasion.toLowerCase()}`],
  ];
  return rules.find(([r]) => r.test(f))?.[1] ?? `Made for ${c.occasion.toLowerCase()}`;
}

const co = (title: string, line = ""): Callout => ({ title, line });
/**
 * The words printed on each listing's infographic image, copied from the image itself, so "Edit text" and
 * "Recreate as editable" start from exactly what the shopper sees (not a paraphrase).
 */
const PRINTED: Record<string, Callout[]> = {
  p2: [co("Button-Down Collar", "A classic, versatile look"), co("Chest Pocket", "Functional and stylish"), co("Full Sleeves", "With buttoned cuffs"), co("Washed-Finish Fabric", "A soft, lived-in look"), co("Everyday Essential", "Easy to style for casual and smart looks")],
  p3: [co("Off-Shoulder Design", "A feminine and stylish look"), co("Delicate Lace Overlay", "Elegant texture with a soft feel"), co("Lined Bodice", "For comfortable coverage"), co("Snap Closure", "At the bottom for easy wear")],
  p4: [co("Button Closure"), co("Belt Loops"), co("Distressed Detail"), co("Classic 5-Pocket Style"), co("Rolled Hem"), co("Durable Denim Fabric")],
  p5: [co("Classic Crew Neck", "A timeless and versatile look"), co("Soft & Comfortable", "Feels gentle on the skin"), co("Breathable Fabric", "Keeps you cool all day"), co("Regular Fit", "A relaxed fit for everyday wear")],
  p6: [co("Classic Collar", "A timeless and polished look"), co("Button Closure", "Stylish and easy to wear"), co("Tie-Up Belt", "Adjustable fit that defines your shape"), co("Front Pockets", "Functional pockets for everyday essentials"), co("Knee-Length Fit", "A versatile length for casual and smart looks")],
  p7: [co("Polo Collar", "Classic and comfortable"), co("Embroidered Detail", "Cute bear logo with “POLO” text"), co("Peplum Hem", "A playful and stylish look"), co("Stretch Leggings", "Soft, flexible fit for active kids")],
  p8: [co("Scoop Neckline", "A flattering and comfortable fit"), co("Flowy Sleeves", "Relaxed and stylish look"), co("Lightweight Fabric", "Soft, breathable and easy to wear"), co("Relaxed Fit", "A loose, flowy silhouette for all-day comfort")],
  p9: [co("V-Neckline", "A flattering and stylish look"), co("Button Front", "Three natural-look buttons add charm"), co("Adjustable Waist Tie", "Side tie-up belt for a customized fit"), co("Cap Sleeves", "Comfortable and easy to wear"), co("Knee-Length", "A versatile length for casual and everyday wear")],
  p10: [co("Ruched Design", "Elegant pleats for a chic, modern look"), co("Premium Material", "Soft, durable and easy to maintain"), co("Versatile Strap", "Detachable & adjustable for shoulder or crossbody wear"), co("Lightweight & Stylish", "Perfect for everyday use and outings")],
  p11: [co("Premium PU Leather", "Durable, textured and easy to maintain"), co("Spacious Design", "Ample room for your daily essentials"), co("Adjustable Strap", "Detachable & adjustable for shoulder or crossbody use"), co("Sturdy Handles", "Comfortable grip with a stylish two-tone look"), co("Structured Shape", "Holds its form while keeping a refined look")],
  p12: [co("Textured Finish", "Stylish, durable and easy to maintain"), co("Spacious Design", "Ample room for your daily essentials"), co("Comfortable Handles", "Sturdy double handles for easy carrying"), co("Versatile & Practical", "Perfect for work, shopping, travel and everyday use")],
  p13: [co("Elegant Embellishment", "Sparkling rhinestone details for a stylish look"), co("Breathable Design", "Stylish cutout pattern keeps your feet airy"), co("Cushioned Footbed", "Soft and comfortable for all-day wear"), co("Stable Block Heel", "Provides balance and easy walking"), co("Lightweight & Versatile", "Perfect for casual, party and festive wear")],
  p14: [co("Stylish Dual Strap", "Modern contrast straps for a chic, trendy look"), co("Block Heel", "Sturdy and comfortable for all-day wear"), co("Cushioned Footbed", "Soft insole for enhanced comfort and support"), co("Lightweight Design", "Easy to walk in, perfect for everyday and occasion wear")],
  p15: [co("Knitted Design", "Stylish open-knit pattern for a breathable look"), co("Lightweight & Comfy", "Soft and airy fabric, ideal for layering"), co("Sleeveless Style", "Easy to pair with tops, shirts and dresses"), co("Button Front", "Classic button closure for a neat and versatile fit"), co("Versatile Layering", "A wardrobe staple for casual and semi-formal looks")],
  p16: [co("Premium Fabric", "Smooth & durable for long-lasting wear"), co("Tailored Fit", "Enhances your silhouette beautifully"), co("Classic Lapel", "Timeless and elegant look"), co("Single Button Closure", "Minimal & stylish design"), co("Full Sleeves", "Perfect for all seasons")],
  p17: [co("Elegant Design", "Sleek pointed toe with a chic slingback style"), co("Adjustable Slingback", "Buckle strap for a secure and custom fit"), co("Lightweight & Comfy", "Designed for comfort even on long wear"), co("Versatile & Stylish", "Perfect for office, parties and special occasions")],
  p18: [co("Lightweight Design", "Feel light, walk easy"), co("Non-Slip Sole", "Step with confidence"), co("Soft Strap", "Gentle on your feet"), co("Vibrant Design", "Add a splash of summer style")],
  p19: [co("Flattering Fit", "Defined waist with a flowy, graceful skirt"), co("Lightweight & Comfortable", "Breathable and easy to wear all day"), co("Smooth Fabric", "Soft, stretchable and wrinkle-resistant"), co("Versatile Style", "Perfect for office, casual outings or special occasions")],
  p20: [co("Soft & Gentle", "Comfortable on your baby’s delicate skin"), co("Breathable Fabric", "Helps keep your baby cool and comfortable"), co("Flexible Fit", "Allows easy movement and all-day comfort"), co("Everyday Essential", "A versatile staple for layering or solo wear")],
  p21: [co("Soft & Comfortable", "Gentle on delicate skin"), co("Lightweight & Breathable", "Keeps your child cool and comfy"), co("Flattering Fit", "Fitted bodice with a flared, twirl-friendly skirt"), co("Charming Floral Print", "A classic and cute look for any occasion")],
  p22: [co("Soft & Comfortable", "Gentle on delicate skin"), co("Breathable Fabric", "Keeps your child cool all day"), co("Charming Design", "Ruffled sleeves and lace details for a cute, elegant look"), co("Lightweight & Flowy", "A relaxed fit for easy movement")],
  p23: [co("Flattering Fit", "A sleek, A-line silhouette that enhances your shape"), co("Charming Print", "Elegant yellow floral pattern for a fresh, feminine look"), co("Lightweight & Comfortable", "Breathable fabric ideal for warm weather"), co("Versatile Style", "Perfect for brunch, vacations, day outings or summer events")],
  p24: [co("Sleek & Modern Fit", "A flattering, figure-skimming silhouette"), co("Smooth & Luxurious Fabric", "Soft, lightweight and comfortable"), co("Adjustable Straps", "Customized fit and added support"), co("Functional Pockets", "Stylish side pockets for small essentials"), co("Versatile Style", "Perfect for parties, dates or special occasions")],
};

/** What the infographic says now: the words printed on its image, or (no image yet) callouts built from the listing. */
export function infographicTextFor(name: string): InfographicText {
  const c = itemFor(name);
  const printed = PRINTED[c.id];
  return { headline: "Product Features", callouts: printed ?? c.features.slice(0, 4).map((t) => ({ title: t, line: lineFor(t, c) })) };
}

/** Facts from the listing's product details, offered as ready callouts so the image never contradicts the listing. */
function factsFor(c: CatalogItem): Callout[] {
  const fitLabel = c.kind === "shoes" ? "Heel" : c.kind === "bag" ? "Dimensions" : "Fit";
  return [
    { title: c.kind === "apparel" ? "Material" : "Outer material", line: c.fabric },
    { title: fitLabel, line: c.fit },
    // "One size" says nothing a shopper can use
    ...(/one size/i.test(c.sizes) ? [] : [{ title: "Sizes", line: c.sizes }]),
    { title: "Care", line: c.care },
    { title: "Made for", line: c.occasion },
  ];
}

/** Saved words per listing and image, kept while the prototype stays open. */
const saved: Record<string, InfographicText> = {};
export const savedInfographicText = (id: string, key: string) => saved[`${id}:${key}`];
/** A deleted version takes its typed words with it (recreating later starts again from the original's words). */
export const clearInfographicText = (id: string, key: string) => void delete saved[`${id}:${key}`];

const bannedIn = (t: string) => bannedTitleWords.find((w) => (/^\w/.test(w) ? new RegExp(`\\b${w}\\b`, "i").test(t) : t.includes(w)));
const claimIn = (t: string) => claimWords.find((w) => t.toLowerCase().includes(w));

export type Check = { banned?: string; long: boolean; claim?: string };
export const check = (t: string, max: number): Check => ({ banned: bannedIn(t), long: t.length > max, claim: claimIn(t) });

/** The message under a field: a blocking error (banned word, too long) or the amber "check first" note for a claim. */
export function Msg({ forId, r, max, text, where = "images" }: { forId: string; r: Check; max: number; text: string; where?: string }) {
  if (r.banned || r.long)
    return (
      <p id={forId} className="pmb-copyedit__err pm-caption">
        {r.banned ? `Amazon doesn't allow “${r.banned}” in ${where}. Remove it to save.` : `Up to ${max} characters so it stays readable on a phone (${text.length} now).`}
      </p>
    );
  if (r.claim)
    return (
      <p id={forId} className="pmb-copyedit__warn pm-caption">
        Check first: Amazon treats “{r.claim}” as a claim that needs proof, such as a lab test report. Keep it only if you have one.
      </p>
    );
  return null;
}

export function InfographicTextEditor({ id, imgKey, onClose }: { id: string; imgKey: string; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const c = itemFor(p.name);
  const start = savedInfographicText(id, imgKey) ?? infographicTextFor(p.name);
  const [headline, setHeadline] = useState(start.headline);
  // The image's callouts plus one empty row to add to (up to the limit)
  const [callouts, setCallouts] = useState<Callout[]>(() => (start.callouts.length < CALLOUTS ? [...start.callouts, { title: "", line: "" }] : start.callouts));

  const head = check(headline, HEADLINE_MAX);
  const rows = callouts.map((co) => ({ title: check(co.title, TITLE_MAX), line: check(co.line, LINE_MAX) }));
  const filled = callouts.filter((co) => co.title.trim());
  // A callout needs a title; its line is optional. At least two callouts, so it's still an infographic.
  const halfDone = callouts.some((co) => !co.title.trim() && co.line.trim());
  const blocked = !!head.banned || head.long || !headline.trim() || rows.some((r) => r.title.banned || r.title.long || r.line.banned || r.line.long) || filled.length < 2 || halfDone;
  const same = JSON.stringify({ headline, callouts: filled }) === JSON.stringify(start);

  // A fact already on the infographic (by its label or its words) isn't offered again
  const said = callouts.map((co) => `${co.title} ${co.line}`.toLowerCase()).join(" | ");
  const facts = factsFor(c).filter((f) => !said.includes(f.title.toLowerCase()) && !said.includes(f.line.toLowerCase()));
  const emptyAt = callouts.findIndex((co) => !co.title.trim() && !co.line.trim());
  const canAdd = callouts.length < CALLOUTS;
  /** Where a new callout goes: the first empty row, or a new row while there's room. */
  const firstEmpty = emptyAt >= 0 ? emptyAt : canAdd ? callouts.length : -1;
  const place = (c: Callout) => setCallouts((cs) => (firstEmpty < cs.length ? cs.map((x, j) => (j === firstEmpty ? c : x)) : [...cs, c]));

  const set = (i: number, k: keyof Callout, v: string) => setCallouts((cs) => cs.map((co, j) => (j === i ? { ...co, [k]: v } : co)));

  const save = () => {
    const next = { headline: headline.trim(), callouts: filled.map((co) => ({ title: co.title.trim(), line: co.line.trim() })) };
    saved[`${id}:${imgKey}`] = next;
    flow.editAsset(id, imgKey, "Text edited by you");
    onClose();
    notify({ message: "Infographic re-rendered with your exact words. Free; it waits for your review and goes live with your next publish." });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={520}
      title="Edit infographic text"
      description="Type the exact words. ListAI re-renders the image with them, letter for letter, in the same design."
      footer={
        <div className="pmb-ifx__foot">
          <span className="pm-caption">Free · waits for your review</span>
          <span className="pmb-ifx__acts">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={blocked || same} onClick={save}>
              Save and re-render
            </Button>
          </span>
        </div>
      }
    >
      <form
        className="pmb-ifx"
        onSubmit={(e) => {
          e.preventDefault();
          if (!blocked && !same) save();
        }}
      >
        <div className="pmb-ifx__field">
          <div className="pmb-ifx__label">
            <label htmlFor="ifx-head" className="pm-title-sm">
              Headline
            </label>
            <span className="pm-caption">
              {headline.length}/{HEADLINE_MAX}
            </span>
          </div>
          <input
            id="ifx-head"
            className={cx("pm-input", (head.banned || head.long) && "is-invalid")}
            value={headline}
            autoFocus
            aria-invalid={!!head.banned || head.long}
            aria-describedby={head.banned || head.long || head.claim ? "ifx-head-msg" : undefined}
            onChange={(e) => setHeadline(e.target.value)}
          />
          <Msg forId="ifx-head-msg" r={head} max={HEADLINE_MAX} text={headline} />
        </div>

        <fieldset className="pmb-ifx__callouts">
          <legend className="pm-title-sm">Callouts</legend>
          <p className="pm-caption">Up to {CALLOUTS}, at least 2. A short title, and one line under it if you like.</p>
          <ol>
            {callouts.map((co, i) => (
              <li key={i} className="pmb-ifx__callout">
                <span className="pmb-ifx__n" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="pmb-ifx__pair">
                  <label className="pm-sr-only" htmlFor={`ifx-t-${i}`}>
                    Callout {i + 1} title
                  </label>
                  <input
                    id={`ifx-t-${i}`}
                    className={cx("pm-input pmb-ifx__title", (rows[i].title.banned || rows[i].title.long || (!co.title.trim() && co.line.trim())) && "is-invalid")}
                    placeholder="Title, e.g. Cushioned footbed"
                    value={co.title}
                    aria-invalid={!!rows[i].title.banned || rows[i].title.long}
                    aria-describedby={`ifx-t-${i}-msg`}
                    onChange={(e) => set(i, "title", e.target.value)}
                  />
                  <Msg forId={`ifx-t-${i}-msg`} r={rows[i].title} max={TITLE_MAX} text={co.title} />
                  {!co.title.trim() && co.line.trim() && (
                    <p id={`ifx-t-${i}-msg`} className="pmb-copyedit__err pm-caption">
                      Add a title for this line, or clear the line.
                    </p>
                  )}
                  <label className="pm-sr-only" htmlFor={`ifx-l-${i}`}>
                    Callout {i + 1} line
                  </label>
                  <input
                    id={`ifx-l-${i}`}
                    className={cx("pm-input pmb-ifx__line", (rows[i].line.banned || rows[i].line.long) && "is-invalid")}
                    placeholder="One line (optional)"
                    value={co.line}
                    aria-invalid={!!rows[i].line.banned || rows[i].line.long}
                    aria-describedby={`ifx-l-${i}-msg`}
                    onChange={(e) => set(i, "line", e.target.value)}
                  />
                  <Msg forId={`ifx-l-${i}-msg`} r={rows[i].line} max={LINE_MAX} text={co.line} />
                </div>
                {(co.title || co.line) && (
                  <button type="button" className="pmb-link pmb-ifx__clear" onClick={() => setCallouts((cs) => cs.map((x, j) => (j === i ? { title: "", line: "" } : x)))}>
                    Clear<span className="pm-sr-only"> callout {i + 1}</span>
                  </button>
                )}
              </li>
            ))}
          </ol>
          {canAdd && emptyAt < 0 && (
            <button type="button" className="pmb-link pmb-ifx__add" onClick={() => setCallouts((cs) => [...cs, { title: "", line: "" }])}>
              <Plus aria-hidden="true" /> Add a callout
            </button>
          )}
          {filled.length < 2 && <p className="pmb-copyedit__err pm-caption">Keep at least 2 callouts.</p>}
        </fieldset>

        {facts.length > 0 && (
          <section className="pmb-ifx__facts" aria-labelledby="ifx-facts">
            <h3 id="ifx-facts" className="pm-title-sm">
              Add from product details
            </h3>
            <p className="pm-caption">{firstEmpty >= 0 ? "Adds a fact from this listing as a callout." : `All ${CALLOUTS} callouts are used. Clear one first to add one of these.`}</p>
            <ul className="pmb-ifx__chips">
              {facts.map((f) => (
                <li key={f.title}>
                  <button
                    type="button"
                    className="pmb-chipbtn"
                    disabled={firstEmpty < 0}
                    onClick={() => place({ title: f.title, line: f.line })}
                  >
                    <Plus aria-hidden="true" /> {f.title} · {f.line}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </form>
    </Drawer>
  );
}
