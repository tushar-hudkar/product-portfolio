import Link from "next/link";
import { FairmarqAppOverlay, FairmarqTrigger } from "@/components/fairmarq-app";
import { AmazonOverlay } from "./amazon-overlay";
import { CatalogueDemo } from "./catalogue-demo";
import { Chapter } from "./chapter";
import { CursorHint } from "./cursor-hint";
import { FadeImage } from "./fade-image";
import { MaaykaStage } from "./maayka-stage";

export const AMAZON_PROTOTYPE = "/prototype/marketplace";

/** The homepage's selected work: one full-width chapter per product, the real product as the visual. */
export function SelectedWork() {
  // ── Projects: one full-width chapter each, the real product as the visual ──
  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-16">
      {/* Section label in the footer's "say hello" hand, in ink (green stays for results and actions), with what it
          holds left-aligned below. Hero → label: 164px on desktop (128 + 36), 128px below lg (96 + 32), always more
          than the gap between projects (128px / 96px). */}
      <div className="mx-auto max-w-6xl px-6 pt-8 lg:pt-9">
        <h2 id="work-title" className="font-hand text-2xl text-foreground">
          selected work
        </h2>
        <p className="mt-1 text-sm text-muted">Products and prototypes you can explore</p>
      </div>

      {/* 01 Amazon Listing */}
      <Chapter
        n="01"
        first
        title="Marketplace Listing Platform"
        meta="Dresma · 2024–25"
        line="Score every listing in a catalog, fix the gaps with AI, and publish once the seller approves, so a whole catalog improves in one pass instead of one listing at a time."
        links={[
          { href: AMAZON_PROTOTYPE, label: "Try the prototype", external: true, primary: true },
          { href: "/work/amazon-listing", label: "See the project" },
          { href: "/work/ai-marketplace-listing", label: "Read the case study" },
        ]}
      >
        {/* Same height as Fairmarq's stage on desktop; turns green on hover like the other stages */}
        <div className="rounded-2xl bg-[#121110] p-4 transition-colors duration-500 hover:bg-[#0b7649] motion-reduce:transition-none sm:p-6 lg:h-[533px] lg:p-0">
          <CatalogueDemo />
        </div>
        <AmazonOverlay />
      </Chapter>

      {/* 02 Fairmarq */}
      <Chapter
        n="02"
        title="Fairmarq"
        meta="Self-initiated · Fintech · 2026"
        line="A decision-support app for people who send money home, travel or get paid from abroad. Built on the psychology of money decisions."
        links={[{ href: "/work/fairmarq", label: "See the project" }]}
        lead={
          <FairmarqTrigger className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors duration-300 ease-out hover:bg-brand motion-reduce:transition-none">
            Try the app
          </FairmarqTrigger>
        }
        fairmarq
      >
        <FairmarqTrigger label="Try the Fairmarq app" className="group group/hint relative block h-[330px] w-full overflow-hidden rounded-2xl bg-[#0b0d0c] px-6 pt-10 pb-0 transition-colors duration-500 hover:bg-[#0b7649] motion-reduce:transition-none sm:h-auto sm:px-12 sm:pt-12">
          {/* Phones rise out of the stage and are cropped at its bottom edge. Hover: the middle one lifts, the sides open out.
              On phones they're drawn larger, so the middle one is readable and the side ones are cut by the stage's edges. */}
          <div className="mx-auto flex max-w-3xl items-end justify-center gap-4 sm:gap-8">
            {["breakdown", "home", "trends"].map((s, i) => (
              <div
                key={s}
                className={`w-[52%] shrink-0 overflow-hidden rounded-t-[28px] sm:w-1/3 sm:shrink border border-b-0 border-[#2c312e] bg-[#151816] p-1.5 pb-0 shadow-[0_36px_48px_-18px_rgba(0,0,0,0.6)] transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none ${
                  i === 1
                    ? // 16px of extra frame hidden below the stage's edge, so the 12px lift never shows the phone's flat bottom
                      "-mb-4 pb-4 group-hover:-translate-y-3"
                    : i === 0
                      ? "translate-y-8 group-hover:translate-y-5 group-hover:-translate-x-2 group-hover:-rotate-2"
                      : "translate-y-8 group-hover:translate-y-5 group-hover:translate-x-2 group-hover:rotate-2"
                }`}
              >
                <FadeImage src={`/work/fairmarq/${s}.jpg`} alt="" width={640} height={1387} className="rounded-t-[22px]" sizes="260px" />
              </div>
            ))}
          </div>
          <CursorHint label="Click to try the app" color="text-white/90" />
        </FairmarqTrigger>
        <FairmarqAppOverlay />
      </Chapter>

      {/* 03 Maayka n Mills */}
      <Chapter
        n="03"
        title="Maayka n Mills™"
        meta="Premium R2U commerce · Brand & product foundation · 2026"
        line="A managed marketplace where city households order regional food made by rural women, shaped with the founder from day one."
        links={[]}
        lead={
          <>
            <Link href="/work/maayka-n-mills" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors duration-300 ease-out hover:bg-brand motion-reduce:transition-none">
              See the project
            </Link>
          </>
        }
      >
        <MaaykaStage />
      </Chapter>
    </section>
  );
}

/** The homepage's closing belief: one line, not a list (the rest of "how I think" lives on About). */
export function Belief() {
  // ── One belief, not a list ──
  // Equal space around the quote: ~200px from the last case study to "how i think", and from the quote to the footer (72px + the footer's 128px margin)
  return (
    <section aria-labelledby="belief" className="mx-auto max-w-6xl px-6 pt-40 pb-[72px] text-center">
      <h2 id="belief" className="font-hand text-2xl text-foreground">how i think</h2>
      {/* "not on the screen." always gets its own line so the contrast lands whole */}
      {/* Editor's Note (the serif already in the repo, Regular only): the belief reads as a quote, apart from the UI type */}
      <p className="mx-auto mt-6 max-w-[22ch] text-3xl leading-tight font-normal tracking-[-0.01em] sm:text-5xl" style={{ fontFamily: "var(--font-editors-note), Georgia, serif" }}>
        The real user journey runs through the user’s mind,<br /> not on the screen.
      </p>
    </section>
  );
}
