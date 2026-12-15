import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Sans } from "next/font/google";
import { ArrowsClockwise, Info, Sparkle, UserCheck, UsersThree } from "@phosphor-icons/react/ssr";
import { PrototypeFab } from "@/components/prototype-fab";
import { pageMetadata } from "@/lib/metadata";
import { Reveal } from "./reveal";
import { LivePrototype } from "./live";
import { BackToTop } from "@/components/back-to-top";
import { WorkNav } from "@/components/work-nav";
import "./amazon-listing.css";

// The platform's own interface typeface, so the story reads in the product's voice.
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-al-sans", display: "swap" });

export const metadata: Metadata = pageMetadata({
  title: "Marketplace Listing Platform",
  description:
    "Designing a system that scores every Amazon listing in a catalog, fixes the gaps with AI, and sends nothing to Amazon until the seller says yes. A working prototype.",
  path: "/work/amazon-listing",
  ogTitle: "Marketplace Listing Platform · Fix every listing, keep the seller in charge",
  images: ["/work/amazon-listing/catalogue.webp"],
});

const PROTOTYPE = "/prototype/marketplace";

/** Chapter number and name. */
function Num({ n, label }: { n: number; label: string }) {
  return (
    <p className="num">
      <b>{String(n).padStart(2, "0")}</b>
      {label}
    </p>
  );
}


const tour = [
  {
    t: "Bring in a catalog",
    path: ["Create Amazon listings", "Integrate Seller Central", "Import 24 listings"],
  },
  {
    t: "Fix the whole catalog",
    path: ["Recommendations", "Apply all"],
  },
  {
    t: "Look inside one listing",
    path: ["Faux Leather Biker Jacket", "Fix all with ListAI", "Approve"],
  },
  {
    t: "Publish it",
    path: ["Publish to Amazon"],
  },
];

const overview = [
  ["Role", "Senior Product Designer — system design and user flows"],
  ["Company", "Dresma"],
  ["Platform", "Web application"],
  ["Timeline", "Feb 2024 – Feb 2025"],
  ["Scope of work", "ListAI workflow, Catalog Insights, Information Architecture"],
  ["Collaboration", "Founders, Product, Engineering and Marketing"],
];

type Who = "sys" | "ai" | "me" | "pro";
const whoName: Record<Who, string> = { sys: "System", ai: "ListAI", me: "Seller", pro: "Pro touch" };
const loop: { t: string; who: Who[]; s: string }[] = [
  { t: "Connect", who: ["me"], s: "The seller approves read access on Amazon’s own consent screen." },
  { t: "Import", who: ["sys"], s: "Titles, images, A+ and categories are copied in. Nothing changes on Amazon." },
  { t: "Score", who: ["sys", "ai"], s: "Every listing is checked against seven parts and its category’s rules." },
  { t: "Recommend", who: ["sys"], s: "Fixes are ranked across the whole catalog, biggest lift first." },
  { t: "Fix", who: ["ai", "me", "pro"], s: "Free ListAI fixes, the seller’s own photos, or our team." },
  { t: "Review", who: ["me"], s: "Before and after, side by side. Approve, regenerate or edit." },
  { t: "Publish", who: ["me"], s: "One batch for everything approved. Now, or at 2:00 AM." },
  { t: "Measure", who: ["sys"], s: "Insights compares sales before and after the change." },
];

const systemDoes = [
  "Imports listings from Seller Central, a photo upload or a spreadsheet",
  "Scores every listing and detects its Amazon category",
  "Ranks fixes across the catalog by how much they lift the score",
  "Shows the cost in credits before anything is spent",
  "Syncs changes made directly on Amazon and scores them again",
];
const sellerDecides = [
  "Which listings to bring in",
  "Whether to apply a fix, and who does it: ListAI, their own photos or Pro touch",
  "Every change, approved one by one or in bulk",
  "When it goes live: now, or tonight at 2:00 AM",
  "Which version wins when Amazon and Dresma differ",
];

const decisions = [
  {
    icon: Sparkle,
    label: "ListAI capability",
    t: "AI never invents",
    s: "ListAI builds only from the listing’s own photos, facts and search data. One invented detail means returns, and the seller pays.",
  },
  {
    icon: UserCheck,
    label: "Seller in charge",
    t: "Nothing reaches Amazon without the seller’s approval",
    s: "Every change waits in review beside the live version. Only the seller publishes, and auto-approve is off until they turn it on.",
  },
  {
    icon: UsersThree,
    label: "Why Pro touch",
    t: "Some work needs people",
    s: "Product video and Premium A+ come from our team within 48 hours. It’s the only thing that costs credits.",
  },
];

const steps = [
  {
    t: "See what lifts the catalog most",
    s: [
      "Fixes ranked across the whole catalog, biggest lift first",
      "Each shows the listings it touches and the points it adds",
      "One click fixes that gap on every listing",
    ],
  },
  {
    t: "Choose what ListAI makes",
    s: [
      "What ListAI will create, with the points for each",
      "The score the listing will reach",
      "Runs only where it’s needed, and nothing already made is redone",
    ],
  },
  {
    t: "Check before and after",
    s: [
      "The old listing and the new one, side by side",
      "The score change for each part",
      "Approve, regenerate or edit; only approved work goes on to publishing",
    ],
  },
];

// Score parts, in the order the score panel shows them, with who can earn each point.
const parts: { name: string; pts: number; who: Who; short: string }[] = [
  { name: "Product angles", pts: 15, who: "me", short: "Angles" },
  { name: "Image retouching", pts: 2, who: "ai", short: "Retouch" },
  { name: "Title & description", pts: 10, who: "ai", short: "Title" },
  { name: "Lifestyle images", pts: 15, who: "ai", short: "Lifestyle" },
  { name: "Infographic", pts: 15, who: "ai", short: "Infographic" },
  { name: "A+ content", pts: 20, who: "ai", short: "Basic A+" },
  { name: "Premium A+", pts: 5, who: "pro", short: "+Premium" },
  { name: "Product video", pts: 15, who: "pro", short: "Video" },
];

const journey: { label: string; t: string; s: string; points?: string[] }[] = [
  {
    label: "Account integration",
    t: "Clear before anyone clicks Allow",
    s: "Before Amazon’s consent screen, the team sees what Dresma will read, and that nothing changes on Amazon until they publish. No Seller Central access, like many agencies? Start from photos or a spreadsheet, or our team sets it up with you.",
  },
  {
    label: "Import",
    t: "Watch the catalog arrive",
    s: "Listings arrive one by one, and scores appear only when the import ends, so no one acts on a half-made score.",
  },
  {
    label: "Sharing data",
    t: "Revenue stays with the people who should see it",
    s: "Brand owners worry their sales get compared, or reach their listing staff. Sharing pays them back with which listings sell and whether a change worked.",
    points: [
      "Optional, and never compared with other sellers",
      "Visible to admins and managers only",
      "Without it, scores and stock still work",
    ],
  },
  {
    label: "Improving",
    t: "You stay in charge",
    s: "ListAI drafts the fixes, but each one waits in review beside the live listing. The team approves it, edits it or asks for another version, and nothing reaches Amazon until they publish.",
  },
  {
    label: "Publishing",
    t: "One calm step to go live",
    s: "Everything before this is private. Approved work goes to Amazon in one batch, now or at 2:00 AM off-peak, and any listing can be rolled back for 30 days.",
  },
];

const metrics = [
  ["28% → 64%", "Activation rate"],
  ["25% → 46%", "Retention rate"],
  ["255 → 872", "Active users"],
];

const monthsHead = ["Month (2024)", "Starting active", "New users", "Activated", "Activation", "Retained", "MoM retention", "Churn", "Ending active", "Cumulative"];
const months = [
  ["May", "255", "220", "62", "28%", "64", "25%", "75%", "284", "875"],
  ["Jun", "284", "260", "91", "35%", "71", "25%", "75%", "331", "1,135"],
  ["Jul", "331", "310", "109", "35%", "93", "28%", "72%", "403", "1,445"],
  ["Aug", "403", "360", "148", "41%", "121", "30%", "70%", "481", "1,805"],
  ["Sep", "481", "420", "193", "46%", "173", "36%", "64%", "593", "2,225"],
  ["Oct", "593", "480", "288", "60%", "243", "41%", "59%", "723", "2,705"],
  ["Nov", "723", "540", "346", "64%", "332", "46%", "54%", "872", "3,245"],
];

export default function AmazonListingPage() {
  const total = parts.reduce((a, p) => a + p.pts, 0);
  return (
    <>
    <div className={`al ${instrument.variable}`} data-dark-hero>
      <Reveal />

      {/* Always-visible way into the prototype (shared with the listing case study): beside the text from 1280px,
          bottom-right on narrower screens, where it steps aside near the end for back-to-top. */}
      <PrototypeFab href={PROTOTYPE} tone="dark" label="Open full screen" ariaLabel="Open the prototype full screen, in a new tab" />

      {/* 1–2 · HERO AND THE PROTOTYPE */}
      <section className="hero">
        <div className="wrap">
          <Link className="back" href="/#work">← All work</Link>
          <p className="eyebrow">Dresma · Marketplace Listing Platform · B2B SaaS</p>
          <h1>Fix every listing in a catalog. <em>Keep the seller in charge.</em></h1>
          <p className="lede">
            Most sellers improve their Amazon listings one at a time, and it’s slow work that’s easy to get wrong. I
            designed a system that scores every listing in a catalog, fixes what it can with AI, and sends nothing to
            Amazon until the seller says yes.
          </p>
          <LivePrototype />

          <div className="try" id="tour">
            <div className="try-top">
              <h2 className="try-h">Key journeys in the prototype</h2>
              <span className="info">
                <button type="button" className="info-btn" aria-label="About the sample data" aria-describedby="sample-tip">
                  <Info size={16} aria-hidden />
                </button>
                <span className="info-tip" role="tooltip" id="sample-tip">
                  The prototype uses sample data: its brands, products, sales and scores are illustrative. Amazon and Seller
                  Central are trademarks of Amazon.com, Inc., used only to describe the integration.
                </span>
              </span>
            </div>
            <ol className="tour">
              {tour.map((j, i) => (
                <li key={j.t}>
                  <span className="k">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{j.t}</h3>
                  <p className="path">
                    {j.path.map((p, k) => (
                      <span key={p}>{k > 0 && <i aria-hidden>→</i>}{p}</span>
                    ))}
                  </p>
                </li>
              ))}
            </ol>
            <a className="pill big-cta" href={PROTOTYPE} target="_blank" rel="noreferrer">
              Open the prototype full screen <span aria-hidden>↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* 3 · GUIDED TOUR sits under the prototype; 4 · OVERVIEW */}
      <section className="ch overview-ch" aria-labelledby="overview-h">
        <div className="wrap overview-wrap" data-rv>
          <h2 className="overview-h" id="overview-h">Project overview</h2>
          <dl className="overview">
            {overview.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* 5 · PROBLEM */}
      <section className="ch problem-ch" id="problem">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={1} label="The problem" />
            <h2>A listing is <em>never finished.</em></h2>
            <p className="lede">
              On Amazon, the listing is the shop. Photos, title, A+ content and video decide whether a shopper buys. But
              Amazon’s rules change, every category has its own, and most sellers have dozens or hundreds of listings. So
              the work never ends. Many brands still do it by hand, one listing at a time. It needs to be faster, and it
              needs to be right.
            </p>
          </div>
          <div className="problem-box" data-rv>
            <div className="scale">
              <div><strong>1 listing</strong><span>Annoying, but it gets done.</span></div>
              <div><strong>24 listings</strong><span>24 rounds of the same work, by the same few people.</span></div>
              <div><strong>500 listings</strong><span>It doesn’t happen at all, and weak listings stay weak.</span></div>
            </div>
            <div className="objective">
              <p className="obj-k">Objective</p>
              <p className="obj-t">
                How might we improve every listing in a catalog automatically, <em>without taking control away from the seller?</em>
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* 7 · SYSTEM */}
      <section className="ch" id="system">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={2} label="System design thinking" />
            <h2>I designed the loop <em>before the screens.</em></h2>
            <p className="lede">
              Listing work isn’t a form you fill in once. It repeats every time Amazon, the season or the product changes.
              So I mapped the cycle first and decided who owns each step.
            </p>
          </div>

          <ol className="loop" data-rv aria-label="The listing loop, in eight steps">
            {loop.map((s, i) => (
              <li key={s.t} className={s.t === "Fix" ? "turn" : ""}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <h4>{s.t}</h4>
                <span className="who">
                  {s.who.map((w) => <span key={w} className={w}>{whoName[w]}</span>)}
                </span>
                <p>{s.s}</p>
              </li>
            ))}
          </ol>
          <p className="loop-back" data-rv>
            <ArrowsClockwise size={22} aria-hidden />
            Then the score starts the next round. A new Amazon rule, a new season or a new product, and the loop runs again.
          </p>
          <div className="key" data-rv>
            <span className="key-i"><span className="who"><span className="sys">System</span></span>runs on its own</span>
            <span className="key-i"><span className="who"><span className="ai">ListAI</span></span>AI, free</span>
            <span className="key-i"><span className="who"><span className="me">Seller</span></span>decides or provides</span>
            <span className="key-i"><span className="who"><span className="pro">Pro touch</span></span>our team, for credits</span>
          </div>

          <div className="sub" data-rv>
            <h3>Who does what</h3>
            <p>Anything AI could get wrong stays with the seller: product angles, facts only they know, claims that need proof, a category ListAI isn’t sure of, and every approval.</p>
          </div>
          <div className="split" data-rv>
            <div>
              <h4>The system does</h4>
              <ul>{systemDoes.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div>
              <h4>The seller decides</h4>
              <ul>{sellerDecides.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </div>

          <div className="sub" data-rv>
            <h3>Three ways a listing gets better</h3>
            <p>Every fix goes to whoever can do it well.</p>
          </div>
          <div className="ways" data-rv>
            <div className="way ai">
              <span className="tag">ListAI · free · about 2 minutes</span>
              <h3>What AI can make well</h3>
              <p>Copy, retouching, lifestyle views, infographics and Basic A+.</p>
            </div>
            <div className="way me">
              <span className="tag">Your photos · only you</span>
              <h3>What only the seller has</h3>
              <p>Real photos of the real product, checked against Amazon’s rules.</p>
            </div>
            <div className="way pro">
              <span className="tag">Pro touch · our team · 48 hours</span>
              <h3>What needs people</h3>
              <p>Product video and Premium A+, made to the benchmark.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8–9 · DECISIONS, LISTAI AND THE WORKFLOW */}
      <section className="ch" id="decisions">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={3} label="Design decisions and the ListAI workflow" />
            <h2>Guardrails that <em>shaped the design.</em></h2>
          </div>
          <ul className="decide" data-rv>
            {decisions.map((d) => (
              <li key={d.t}>
                <span className="d-icon" aria-hidden><d.icon size={22} weight="regular" /></span>
                <span className="d-label">{d.label}</span>
                <h3>{d.t}</h3>
                <p>{d.s}</p>
              </li>
            ))}
          </ul>

          <div className="sub" id="listai" data-rv>
            <h3>What ListAI does, and what it never does</h3>
          </div>
          <div className="does" data-rv>
            <div className="yes">
              <span className="label v">ListAI does</span>
              <ul>
                <li>Detects each listing’s Amazon category, and asks when it isn’t sure</li>
                <li>Scores every listing against its category’s rules</li>
                <li>Writes the title, description and bullets with real search keywords, in the brand’s voice</li>
                <li>Retouches product photos and checks the seller’s uploads against Amazon’s image rules</li>
                <li>Creates lifestyle views, infographics and Basic A+</li>
                <li>Learns from each rejection: a reworded claim goes on the brand’s list of words to avoid</li>
              </ul>
            </div>
            <div className="no">
              <span className="label">ListAI never</span>
              <ul>
                <li>Draws a product angle</li>
                <li>Writes a claim that needs proof</li>
                <li>Uses a search term that would bring the wrong shoppers</li>
                <li>Rewrites what our team made with Pro touch</li>
                <li>Publishes anything</li>
              </ul>
            </div>
          </div>


          <div className="sub" data-rv>
            <h3>The ListAI workflow, in three steps</h3>
          </div>
          <ol className="flow-steps" data-rv>
            {steps.map((st, i) => (
              <li key={st.t}>
                <span className="step-badge">Step {i + 1}</span>
                <h4>{st.t}</h4>
                <ul>{st.s.map((x) => <li key={x}>{x}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 10 · SCORE */}
      <section className="ch" id="score">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={4} label="How the score works" />
            <h2>A score the seller <em>can check.</em></h2>
            <p className="lede">
              Listing health measures what’s live on Amazon today, not what’s sitting in Dresma. Every point comes from a
              rule the seller can read, and every missing point comes with a way to earn it.
            </p>
          </div>

          <p className="label" data-rv>Every listing, out of 97 · coloured by who can earn the points</p>
          <div
            className="bar97"
            data-rv
            role="img"
            aria-label={`Score out of ${total}: ListAI can earn 62 points (retouching 2, title and description 10, lifestyle 15, infographic 15, Basic A+ 20), the seller's photos 15 (product angles), and Pro touch 20 (Premium A+ 5, video 15).`}
          >
            {parts.map((p) => (
              <div key={p.name} className={p.who} style={{ flexGrow: p.pts }}>
                <b>{p.pts}</b>
                <span>{p.short}</span>
              </div>
            ))}
          </div>
          <div className="bar97-scale" aria-hidden data-rv><span>0</span><span>ListAI 62 · your photos 15 · Pro touch 20</span><span>97</span></div>
          <div className="key" data-rv>
            <span className="key-i"><span className="who"><span className="ai">ListAI</span></span>free</span>
            <span className="key-i"><span className="who"><span className="me">Your photos</span></span>only the seller</span>
            <span className="key-i"><span className="who"><span className="pro">Pro touch</span></span>our team, for credits</span>
          </div>

          <div className="sub" data-rv>
            <h3>One rule for every score bar</h3>
            <p>The same three fills on every screen, so a draft never looks like it’s already live.</p>
          </div>
          <div className="legend3 tight" data-rv>
            <div><i className="sw s1" /><h4>Solid</h4><p>Live on Amazon now. The only part shoppers see.</p></div>
            <div><i className="sw s2" /><h4>Purple hatch</h4><p>Improved in Dresma, waiting for the seller to publish.</p></div>
            <div><i className="sw s3" /><h4>Light hatch</h4><p>What ListAI could still add for free.</p></div>
          </div>
        </div>
      </section>

      {/* 11 · THE USER'S VIEW */}
      <section className="ch" id="seller">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={5} label="The user’s view" />
            <h2>Getting started, <em>whoever you are.</em></h2>
            <p className="lede">
              A brand owner, an e-commerce manager and an agency all start in the same place, but each worries about
              something different. Every step answers that worry before it’s asked.
            </p>
          </div>
          <ol className="journey">
            {journey.map((j, i) => (
              <li key={j.t} data-rv>
                <div className="j-mark"><span className="j-n">{String(i + 1).padStart(2, "0")}</span><span className="j-label">{j.label}</span></div>
                <div className="j-body">
                  <h3>{j.t}</h3>
                  <p>{j.s}</p>
                  {j.points && <ul className="ticks">{j.points.map((x) => <li key={x}>{x}</li>)}</ul>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 13 · METRICS */}
      <section className="ch" id="metrics">
        <div className="wrap">
          <div className="head" data-rv>
            <Num n={6} label="Outcomes" />
            <h2>What changed <em>after launch.</em></h2>
            <p className="lede">On Dresma’s live Amazon Listing platform, May to November 2024, better activation and retention grew its active users from 255 to 872.</p>
          </div>
          <div className="stats three" data-rv>
            {metrics.map(([n, w]) => (
              <div key={w}>
                <strong>{n}</strong>
                <span className="what">{w}</span>
              </div>
            ))}
          </div>
          <div className="months" data-rv role="region" aria-labelledby="months-cap" tabIndex={0}>
            <table>
              <caption id="months-cap">Month by month on the Amazon Listing platform, 2024</caption>
              <thead>
                <tr>{monthsHead.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
              </thead>
              <tbody>
                {months.map(([m, ...r]) => (
                  <tr key={m}>
                    <th scope="row">{m}</th>
                    {r.map((v, i) => <td key={i}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <BackToTop tone="light" />
    </div>
    {/* Outside .al, so its element styles don't reach the links. */}
    <WorkNav current="amazon-listing" palette="listing" />
    </>
  );
}
