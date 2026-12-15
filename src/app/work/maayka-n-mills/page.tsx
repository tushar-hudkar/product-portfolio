import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fraunces, Noto_Sans_Devanagari } from "next/font/google";
import { pageMetadata } from "@/lib/metadata";
import { GeneralSans } from "./general-sans";
import { Reveal } from "./reveal";
import "./maayka.css";

// Maayka's own typefaces: Fraunces for headings (SIL OFL) and General Sans for text (loaded from Fontshare, see general-sans.tsx).
const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], variable: "--font-mk-serif", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: "500", variable: "--font-mk-deva", display: "swap" });

export const metadata: Metadata = pageMetadata({
  title: "Maayka n Mills™",
  description:
    "Building the core of a food brand from zero: a managed marketplace where city households order regional food made by rural women, for a date they choose.",
  path: "/work/maayka-n-mills",
  ogTitle: "Maayka n Mills™ · Food from the home every woman goes back to",
  images: ["/work/maayka-n-mills/batch-card.webp"],
});

const SITE = "https://maaykanmills.com/";

// The turning kolam from the Maayka logo: one free-hand line around four dots.
const KOLAM = "M32 32C31 21 22 11 15 17S20 31 32 32C43 31 53 22 47 15S33 20 32 32C33 43 42 53 49 47S44 33 32 32C21 33 11 42 17 49S31 44 32 32Z";
const DOTS: [number, number][] = [[22, 22], [42, 22], [42, 42], [22, 42]];

function Kolam({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="8 8 48 48" className={className} aria-hidden>
      <path d={KOLAM} pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" fill="currentColor" />)}
    </svg>
  );
}

/** Chapter marker: the kolam's dots, one more for each chapter, instead of numbers. */
function Mark({ n, label }: { n: number; label: string }) {
  return (
    <p className="mark">
      <span className="dots" aria-hidden>
        {Array.from({ length: n }, (_, i) => <i key={i} />)}
      </span>
      {label}
    </p>
  );
}

const voices = [
  {
    who: "The city household",
    line: "“Is this really homemade, and is it safe?”",
    body: "Affluent home cooks in Pune, Mumbai and Bengaluru, and people living far from the region they grew up in. They remember how papad and pickle should taste, and they have learned to distrust the word “homemade”.",
    gets: "Food with a named maker, a dated batch and evidence they can check, delivered on a day they choose.",
  },
  {
    who: "The woman who makes it",
    line: "“I can make it. I can’t sell it beyond my village.”",
    body: "Women producers and self-help groups who make food the slow way: sun-dried, stone-ground, wood-pressed. An online shop means photos, licences, labels, payments and couriers she can’t run alone.",
    gets: "Orders planned into batches she can make, a price per pack she agrees, and her name on every pack. No storefront to manage.",
  },
  {
    who: "Maayka, the provider",
    line: "“Can we promise only what we can make?”",
    body: "The team in the middle: verifying kitchens and licences, planning batches against real capacity, checking every batch at the hub, packing for the journey and owning the customer.",
    gets: "A system where capacity, deadlines and checks drive what the storefront says, so it never sells what can’t be made.",
  },
];

const pipeline = [
  ["Find & assess", "Referral or application, a kitchen visit and hygiene check"],
  ["Agree the spec", "Recipe, ingredients, batch size and checks, signed per product"],
  ["Verify", "Licence checked on the portal, lab test where the category needs it"],
  ["Tell the story", "Photos and story, approved by her, in her words"],
  ["Customer picks a date", "Only dates a batch can actually make"],
  ["Batch is made", "Sized to real orders, made after they’re placed"],
  ["Checked at the hub", "Quality check, packed by care class"],
  ["Delivered on the date", "With a batch code that traces back to her"],
];

const pantry = [
  { cat: "Millets & ready-mixes", eg: "Ragi, jowar, khapli, bhajani", care: "Fresh", rule: "Milled after the order, with a milled-on date" },
  { cat: "Pickles", eg: "Lemon, amla, raw mango", care: "Fragile", rule: "Glass, induction-sealed, packed upright" },
  { cat: "Papad & sun-dried", eg: "Sabudana, rice, kurdai", care: "Moisture-sensitive", rule: "Made in the dry months, sold as seasonal batches" },
  { cat: "Cold-pressed oils", eg: "Groundnut, sesame, safflower", care: "Light & air sensitive", rule: "Dark glass or tin, a pressed-on date" },
  { cat: "Regional masalas", eg: "Goda, Kala, Malvani", care: "Aroma & safety sensitive", rule: "Ground in small lots, tested for safety" },
  { cat: "Superfoods", eg: "Makhana first", care: "Moisture-sensitive", rule: "No health claims without a lab report" },
];

const voice = [
  ["Specific", "Names, places, dates and methods over adjectives.", "Sunita learned papad-making from her mother-in-law and now leads a group of eleven women."],
  ["Honest about limits", "Says what is verified and what isn’t yet.", "No lab report for this product yet."],
  ["Warm, never pitying", "Respect for the craft. Never “help poor women”.", "We say what producers earn and decide, never that we “empower” them."],
  ["Quietly premium", "Calm and unhurried. Quality speaks.", "No hurry, no countdown, no “limited time”."],
];

const trust = [
  ["The maker, named", "Every product and pack names the woman or group who made it, and their village."],
  ["Tests, product by product", "Which lab, what it tested and when. If a product hasn’t been tested, its page says so."],
  ["States labelled honestly", "Uploaded, under review, verified and QC-passed are never blurred into one “verified” tick."],
  ["Every batch traceable", "A code beside the QR on the pack opens that batch: who made it, when, and how it was checked."],
  ["Dates we can keep", "Only dates a batch can make. If a batch can’t go ahead: a new date or a full refund."],
  ["One honest price", "No strike-throughs, timers, pop-ups or offer bars. Scarcity shown only when it’s true."],
];

const moat = [
  ["Verified trust", "Evidence per product and per batch takes real kitchens, real licences and real tests. It can’t be designed overnight."],
  ["Real producer relationships", "Kitchen visits, signed specs and fair pay per pack. Trust with producers is built one village at a time."],
  ["Regional curation", "Many regions, one standard. Not a single-recipe brand."],
  ["Seasonal batch planning", "Papad in the dry months, amla in winter. The calendar is the catalogue."],
  ["An emotional brand", "A name that means the home a woman goes back to. A feeling, not a feature."],
];

export default function MaaykaPage() {
  return (
    <div className={`mk ${fraunces.variable} ${deva.variable}`} data-dark-hero>
      <GeneralSans />
      <Reveal />

      {/* HERO */}
      <section className="hero">
        <div className="wrap">
          <Link className="back" href="/#work">← All work</Link>
          <Kolam className="hero-kolam" />
          <p className="eyebrow">Maayka n Mills™ · Food marketplace · Brand &amp; product foundation · 2026</p>
          <h1>
            Food from the home every woman <em>goes back to.</em>
          </h1>
          <p className="lede">
            In Hindi, <i>maayka</i> is a married woman’s mother’s home. In Marathi it is{" "}
            <span lang="mr" className="deva">माहेर</span>: where the pickle jar is always full and the flour is ground the
            week you arrive. I designed the foundation of a marketplace that brings that food to city homes, made by the women
            who still make it that way.
          </p>
          <ul className="facts">
            <li><span>Role</span>Product designer from day one, with the founder</li>
            <li><span>Scope</span>Business goal, model, categories, story, brand, trust, future scope</li>
            <li><span>Stage</span>Coded prototype with sample data. Not launched</li>
          </ul>
          <p className="site">
            <a href={SITE} target="_blank" rel="noreferrer">Visit maaykanmills.com <span aria-hidden>↗</span></a>
            <span className="faint">Private test site for now</span>
          </p>
        </div>
      </section>

      {/* 1 · THREE VOICES */}
      <section className="ch" id="voices">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={1} label="One jar, three people" />
            <h2>Every jar has to keep <em>three promises.</em></h2>
            <p className="lede">
              A jar of lemon pickle sits between three people who want different things. The product only works if all three
              get what they need from the same jar, so I designed from all three sides at once.
            </p>
          </div>
          <div className="voices">
            {voices.map((v) => (
              <article key={v.who} className="voice" data-rv>
                <p className="who">{v.who}</p>
                <blockquote>{v.line}</blockquote>
                <p className="body">{v.body}</p>
                <p className="gets"><span>What Maayka gives</span>{v.gets}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 2 · THE GAP */}
      <section className="ch" id="gap">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={2} label="The gap" />
            <h2>Two shelves, and <em>neither is enough.</em></h2>
          </div>
          <div className="shelves" data-rv>
            <div className="shelf">
              <p className="tag">The fast shelf</p>
              <h3>Quick commerce &amp; supermarkets</h3>
              <p>Groceries in ten minutes, made in factories at scale. Thin regional range, generic taste, no maker. More than two-thirds of India’s online grocery orders already go here.</p>
            </div>
            <div className="shelf mid">
              <p className="tag">The missing shelf</p>
              <h3>Maayka</h3>
              <p>Food a named woman made, checked and dated, packed for the journey and delivered on the day you planned. Slower on purpose.</p>
            </div>
            <div className="shelf">
              <p className="tag">The real shelf</p>
              <h3>WhatsApp sellers &amp; “homemade” brands</h3>
              <p>Authentic, but no labels, dates or tests and unreliable delivery. Or D2C brands built on discounts and stock photos, where the maker is a logo, not a person.</p>
            </div>
          </div>
          <blockquote className="pull" data-rv>
            How might we make waiting for food feel like anticipation, and make trust something you can <em>check</em>, not take on faith?
          </blockquote>
        </div>
      </section>

      {/* 3 · THE FOUNDATION */}
      <section className="ch" id="model">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={3} label="The business foundation" />
            <h2>She makes the food. <em>Maayka does everything else.</em></h2>
            <p className="lede">
              The business goal: prove that affluent city households will order ahead, wait for a date and pay for provenance,
              then launch in Pune and Mumbai. The model behind it is a <b>managed marketplace</b>. Producers don’t list, photograph
              or ship. Maayka sells under its own licence, owns the customer and coordinates every step.
            </p>
          </div>
          <ol className="pipe" data-rv>
            {pipeline.map(([t, s], i) => (
              <li key={t} className={i === 4 ? "turn" : ""}>
                <span className="k">{String(i + 1).padStart(2, "0")}</span>
                <b>{t}</b>
                <span className="s">{s}</span>
              </li>
            ))}
          </ol>
          <p className="pipe-note faint" data-rv>Steps 1–4 happen once per producer. Steps 5–8 happen for every batch.</p>

          <div className="split" data-rv>
            <div>
              <h3>Where the money goes</h3>
              <p className="muted">The producer agrees her pay per pack. Maayka sets one selling price on top: packaging, logistics, its margin and GST. No discounts to fund, so no pressure on her pay.</p>
              <div className="price" role="img" aria-label="Selling price built from producer pay, packaging, logistics, Maayka's margin and GST">
                <i style={{ flexGrow: 4 }}>Her pay</i>
                <i style={{ flexGrow: 1.2 }}>Pack</i>
                <i style={{ flexGrow: 1.4 }}>Delivery</i>
                <i style={{ flexGrow: 1.4 }}>Margin</i>
                <i style={{ flexGrow: 1 }}>GST</i>
              </div>
              <p className="faint small">Illustrative proportions. Real figures come from the pilot.</p>
            </div>
            <div>
              <h3>Two engines</h3>
              <p className="muted"><b>B2C builds the brand.</b> Stories, premium pricing and proof, sold on the site first.</p>
              <p className="muted"><b>B2B brings the volume.</b> Corporate gifting, gourmet stores and premium hotels, where the story still earns a premium and standing orders give producers steady work.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 · THE PANTRY */}
      <section className="ch" id="pantry">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={4} label="Product & categories" />
            <h2>A pantry where <em>the food sets the rules.</em></h2>
            <p className="lede">
              Six categories, chosen for food that city shelves don’t carry well. Each product also gets a <b>care class</b>,
              which decides its packaging, its delivery rules and the freshness details on its page. Research showed untreated
              bajra flour can turn rancid in 5–10 days, so fresh flour is milled only after the order, and offered only where
              delivery is fast enough.
            </p>
          </div>
          <div className="pantry" data-rv>
            {pantry.map((p) => (
              <div key={p.cat} className="row">
                <h3>{p.cat}<span>{p.eg}</span></h3>
                <p className="care">{p.care}</p>
                <p className="rule">{p.rule}</p>
              </div>
            ))}
          </div>
          <p className="cut" data-rv>
            <b>What we left out matters too.</b> Generic spices are out: only region-specific blends. Chivda and festive snacks
            don’t get a shelf; they go into festive boxes, made to order in season. Forest and tribal produce is parked for later.
          </p>
        </div>
      </section>

      {/* 5 · WAITING */}
      <section className="ch" id="waiting">
        <div className="wrap two">
          <div className="head" data-rv>
            <Mark n={5} label="The core idea" />
            <h2>Waiting, <em>by design.</em></h2>
            <p className="lede">
              Planned ordering is the product, not a delay to apologise for. You choose a delivery date on the product page;
              the producer’s batch is scheduled around it. A batch is only as big as the producer can make, so “114 of 400
              left” is a fact, never a sales trick.
            </p>
            <ul className="ticks">
              <li>The date picked on the product page carries all the way to checkout</li>
              <li>Five honest states: Available now, Pre-order open, Batch full, Temporarily unavailable, Seasonal return</li>
              <li>On phones, price, date and the main action stay pinned in reach</li>
            </ul>
          </div>
          <figure className="shot tall" data-rv>
            <Image src="/work/maayka-n-mills/mobile-product.webp" alt="Two phone screens of a product page: Sabudana Papad by Sunita Pawar, with pack sizes, a PIN code check and a grid of delivery dates, and a bar pinned to the bottom with the price, chosen date and Pre-order button" width={2240} height={2406} sizes="(min-width: 960px) 520px, 100vw" />
            <figcaption>Prototype screens. Producer and product details are sample data.</figcaption>
          </figure>
        </div>
      </section>

      {/* 6 · BRAND */}
      <section className="ch brand" id="brand">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={6} label="The brand" />
            <h2>Luxury made of things <em>that can’t be faked.</em></h2>
            <p className="lede">
              Most luxury is made of rare materials. Maayka’s is made of <b>time</b> (sun-dried over weeks), <b>provenance</b>{" "}
              (a named woman, a named village, a dated batch), <b>true scarcity</b> and <b>care</b>. We called it “the richness
              of the real”.
            </p>
          </div>

          <blockquote className="pull" data-rv>
            Maayka presents the food of India’s villages the way the world presents its finest crafts: named, numbered,
            cherished and verified.
          </blockquote>

          <div className="brief" data-rv>
            <div>
              <p className="tag">Positioning</p>
              <p>A curated marketplace for regional Indian food, made by named women producers and delivered on the date you choose. <b>Not another grocery app.</b></p>
            </div>
            <div>
              <p className="tag">Who it’s for</p>
              <p>Affluent households who cook at home and pay for provenance. Not bargain hunters, not ten-minute delivery.</p>
            </div>
            <div>
              <p className="tag">Emotional territory</p>
              <p>Belonging, “your own”, the taste of home, courage. Being part of the progress, <b>not a helping hand</b>.</p>
            </div>
          </div>

          <h3 className="sub" data-rv>How it speaks</h3>
          <div className="voice-table" data-rv>
            {voice.map(([t, m, ex]) => (
              <div key={t} className="vrow">
                <b>{t}</b>
                <span className="muted">{m}</span>
                <span className="ex">“{ex}”</span>
              </div>
            ))}
          </div>
          <p className="words" data-rv>
            <span><b>Words we own</b> batch · made for you · made on · stone-ground · sun-dried · wood-pressed · planned</span>
            <span><b>Words we never use</b> “lab tested” · “100% pure” · “superfood” as a claim · “hurry” · “instant” · “empower”</span>
          </p>

          <div className="logo-story" data-rv>
            <div className="logo-art">
              <Image src="/work/maayka-n-mills/logo-light.webp" alt="Maayka n Mills logo: the turning kolam, a free-hand line looping around four dots, beside the name in spaced capitals with ™" width={1160} height={196} sizes="(min-width: 960px) 460px, 90vw" />
            </div>
            <div>
              <h3>Six rounds to one line</h3>
              <p className="muted">
                The first marks were literal: a hand-mill, a papad disc, a batch seal. They described the product but didn’t
                carry a feeling. Later rounds looked for symbols from the producers’ own world: women singing at the grinding
                stone, a winnowing basket, a grain that opens into a doorway, and the <b>kolam</b>, drawn at the threshold of a
                home each morning. The turning kolam won: one unbroken, free-hand line around four dots. It reads at 16 pixels,
                prints in one colour on kraft paper, and its looser siblings became doodles for packaging. The name sits beside
                it in calm spaced capitals, with ™ until the trade mark is registered.
              </p>
            </div>
          </div>

          <div className="system" data-rv>
            <div><span className="sw" style={{ background: "#24503a" }} /><b>Leaf green</b><span className="faint">The one action colour, and the logo</span></div>
            <div><span className="sw" style={{ background: "#f6f2ec" }} /><b>Warm band</b><span className="faint">White pages with warm-neutral bands</span></div>
            <div><span className="sw" style={{ background: "#a33b28" }} /><b>Brick</b><span className="faint">Only for errors and “batch full”</span></div>
            <div><span className="sw" style={{ background: "#c2912f" }} /><b>Ochre</b><span className="faint">Only for rating stars</span></div>
            <div><span className="sw sq" /><b>Square corners</b><span className="faint">Like a printed label. Only small tags stay round</span></div>
            <div><span className="sw type">Aa</span><b>Fraunces + a clean sans</b><span className="faint">Warm serif for names, Devanagari as an accent</span></div>
          </div>
        </div>
      </section>

      {/* 7 · TRUST */}
      <section className="ch" id="trust">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={7} label="Trust signals" />
            <h2>Proof, <em>not promises.</em></h2>
            <p className="lede">
              The usual trust signals on Indian food sites are badges: “Lab tested”, “100% natural”, “FSSAI approved”. They cost
              nothing to add, so customers have learned to ignore them. Maayka replaces every badge with something you can check.
            </p>
          </div>
          <div className="trust" data-rv>
            {trust.map(([t, s]) => (
              <div key={t}><h3>{t}</h3><p className="muted">{s}</p></div>
            ))}
          </div>
          <div className="pair" data-rv>
            <figure className="shot">
              <Image src="/work/maayka-n-mills/batch-card.webp" alt="Batch now open: Sabudana Papad by Sunita Pawar, Junnar, with a Batch Card showing 114 of 400 packs left, orders close 9 December, made from 11 December, delivered 23 December to 11 January, batch MKA-PAP-SAB-01" width={2240} height={952} sizes="(min-width: 960px) 1080px, 100vw" />
              <figcaption><b>The Batch Card.</b> Every batch shown like a numbered edition.</figcaption>
            </figure>
            <figure className="shot">
              <Image src="/work/maayka-n-mills/traceability.webp" alt="Lot page for Sun-cured Lemon Pickle, lot MKA-PIC-LEM-08, by Kokan Swaad Women's Collective: made-on and best-before dates, the hub quality check, a note that this lot wasn't tested itself and which batch the lab report is from, and the licence" width={1480} height={1628} sizes="(min-width: 960px) 520px, 100vw" />
              <figcaption><b>Behind the QR code.</b> The page says plainly when this lot wasn’t tested itself.</figcaption>
            </figure>
          </div>
          <div className="never" data-rv>
            <p className="tag">What Maayka will never do</p>
            <p>Discount badges · fake urgency or scarcity · generic claims without evidence · stock or AI images presented as real · pity-based stories of rural poverty · another brand’s look</p>
          </div>
        </div>
      </section>

      {/* 8 · MOAT */}
      <section className="ch" id="moat">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={8} label="Our moat" />
            <h2>What a competitor <em>can’t copy quickly.</em></h2>
            <p className="lede">A website can be copied in a week. These take years of real relationships and records.</p>
          </div>
          <ol className="moat">
            {moat.map(([t, s], i) => (
              <li key={t} data-rv>
                <span className="n">{i + 1}</span>
                <h3>{t}</h3>
                <p className="muted">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 9 · ROLE */}
      <section className="ch" id="role">
        <div className="wrap narrow">
          <div className="head" data-rv>
            <Mark n={9} label="My role" />
            <h2>From a blank page <em>to a working core.</em></h2>
          </div>
          <div className="role" data-rv>
            <p>
              I worked on Maayka n Mills from the first page of the plan, with the founder, who sets the direction and signs off
              decisions. I defined the business goal and the managed-marketplace foundation, shaped the product idea and the
              categories, wrote the storyline and brand brief, led the brand identity and the trust system, and mapped the future
              scope.
            </p>
            <p>
              I designed and directed a working prototype, and the code was written with Claude Code, an AI coding assistant.
              That let me test every idea on a real phone, from a delivery date that has to survive checkout to a batch page
              that has to tell the truth, and audit four core journeys before anyone else saw them.
            </p>
            <ul className="chips">
              <li>Business model</li><li>Product strategy</li><li>Brand brief &amp; identity</li><li>Information architecture</li>
              <li>Trust design</li><li>Design system</li><li>Prototype, built with AI</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 10 · NEXT */}
      <section className="ch" id="next">
        <div className="wrap">
          <div className="head" data-rv>
            <Mark n={10} label="Future scope" />
            <h2>Where it goes <em>from here.</em></h2>
            <p className="lede">
              Nothing has launched yet, so there are no results to report. Every producer, photo, licence, test and review in the
              prototype is sample data. These are the plans, written as plans.
            </p>
          </div>
          <div className="horizons" data-rv>
            <div>
              <p className="tag">Now</p>
              <h3>Prove it</h3>
              <p className="muted">Design sign-off, then a usability test with 5–8 target customers. Target: at least 80% order for a chosen date without help. Real photography with pilot producers, with written consent.</p>
            </div>
            <div>
              <p className="tag">Year 1</p>
              <h3>The Maharashtra chapter</h3>
              <p className="muted">A small paid pilot first, then 8–15 producers and about 25 verified products, Pune and Mumbai plus pan-India shipping. Planned targets: on-time delivery above 95%, repeat orders above 25%.</p>
            </div>
            <div>
              <p className="tag">Years 2–5</p>
              <h3>Region by region</h3>
              <p className="muted">New regional chapters from Konkan to Bihar, festive and gifting boxes, a “Maayka Box” subscription, then the diaspora abroad, and a trusted mark for women-made regional food.</p>
            </div>
          </div>
          <p className="north" data-rv>
            <span className="tag">The measure that matters</span>
            Repeat orders delivered on the promised date, every month. It needs demand, trust and reliability at once, which is
            the whole model in one number. Its companion: income paid to producers.
          </p>
          <div className="end" data-rv>
            <Kolam className="end-kolam" />
            <a href={SITE} target="_blank" rel="noreferrer" className="textlink">maaykanmills.com ↗</a>
            <Link href="/#work" className="textlink">← Back to all work</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
