import Image from "next/image";
import Link from "next/link";
import { SectionIntro } from "./section-intro";
import { FairmarqAppOverlay, FairmarqTrigger } from "./fairmarq-app";

// Projects you can try. Row 1: Amazon Listing (Dresma) wide on the left, Maayka on the right.
// Row 2: Fairmarq full width, in the look of its earlier homepage band (three stacked screens that fan out on hover).
// Cards are plain blocks with explicit CTAs (a card can't be one link when it holds several).
// CTA order everywhere: Try the prototype (the one filled button), See the project, Read the case study.

const AMAZON_PROTOTYPE = "/prototype/marketplace";
// Password-protected test site for now; drop the "Private test site" note once it is public.
const MAAYKA_SITE = "https://maaykanmills.com/";

/** A field of tiny crosshairs on an invisible 48px grid, like a design tool's canvas; faint, and fading out at the edges. */
function CrosshairGrid({ className }: { className: string }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute ${className}`}>
      <defs>
        <pattern id="crosshairs" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M24 20.5v7M20.5 24h7" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#crosshairs)" />
    </svg>
  );
}

/** The one filled button on a card: light on dark, so it stays "ink" in the card's own palette. */
function PrimaryCta({ href, children, bg, fg }: { href: string; children: React.ReactNode; bg: string; fg: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group/cta inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-opacity hover:opacity-90"
      style={{ background: bg, color: fg }}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5">↗</span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** Text CTA with an underline that brightens on hover. */
function TextCta({ href, children, muted, ink, line }: { href: string; children: React.ReactNode; muted: string; ink: string; line: string }) {
  return (
    <Link
      href={href}
      className="group/cta inline-flex items-center gap-2 text-sm underline underline-offset-[6px] transition-colors [color:var(--muted)] [text-decoration-color:var(--line)] hover:[color:var(--ink)] hover:[text-decoration-color:var(--ink)] focus-visible:[color:var(--ink)]"
      style={{ ["--muted" as string]: muted, ["--line" as string]: line, ["--ink" as string]: ink }}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover/cta:translate-x-1">→</span>
    </Link>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2.5" y="7" width="11" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Amazon Listing: logo, line, three CTAs, then the catalogue page in a browser frame that opens the prototype. */
function AmazonCard() {
  const c = { bg: "#121110", ink: "#f2efe9", muted: "#a8a29a", line: "#3a3631", border: "#2a2723" };
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border" style={{ background: c.bg, color: c.ink, borderColor: c.border }}>
      <div className="px-8 pt-8 sm:px-10 sm:pt-10">
        {/* Dresma wordmark, turned light for the dark card. */}
        <Image src="/logos/dresma-wordmark.svg" alt="Dresma" width={441} height={139} className="h-5 w-auto invert" />
        <h3 className="mt-6 text-3xl font-semibold tracking-tight">Marketplace Listing Platform</h3>
        <p className="mt-3 max-w-[46ch] text-base leading-relaxed" style={{ color: c.muted }}>
          Score every listing in a catalog, fix the gaps with AI, and publish once the seller approves, so a whole catalog improves in one pass instead of one listing at a time.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <PrimaryCta href={AMAZON_PROTOTYPE} bg={c.ink} fg={c.bg}>Try the prototype</PrimaryCta>
          <TextCta href="/work/amazon-listing" {...c}>See the project</TextCta>
          <TextCta href="/work/ai-marketplace-listing" {...c}>Read the case study</TextCta>
        </div>
      </div>

      {/* One browser frame: the catalogue with a listing's side panel open (score, what each part needs,
          Fix all with ListAI). Lifts a little on hover. */}
      <a
        href={AMAZON_PROTOTYPE}
        target="_blank"
        rel="noreferrer"
        aria-label="Try the Amazon Listing prototype (opens in a new tab)"
        className="mt-auto block px-8 pt-8 pb-8 outline-offset-4 sm:px-10 sm:pt-10 sm:pb-10"
      >
        <BrowserFrame
          className="group-hover:-translate-y-1.5"
          src="/work/amazon-listing/listings-quick-view.webp"
          alt="Amazon Listing catalogue with a listing open: score 10 out of 97, what each part scores and Fix all with ListAI"
          width={1800}
          height={1121}
        />
      </a>
    </article>
  );
}

/** A simple browser frame (three dots) around a prototype screen. */
function BrowserFrame({ className, src, alt, width, height }: { className: string; src: string; alt: string; width: number; height: number }) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#2f2c28] bg-[#1a1917] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-out motion-reduce:transition-none ${className}`}
    >
      <div className="flex h-7 items-center gap-1.5 border-b border-[#2f2c28] px-3" aria-hidden>
        <i className="size-2 rounded-full bg-[#3a3732]" />
        <i className="size-2 rounded-full bg-[#3a3732]" />
        <i className="size-2 rounded-full bg-[#3a3732]" />
      </div>
      <Image src={src} alt={alt} width={width} height={height} sizes="(min-width: 1024px) 600px, 80vw" />
    </div>
  );
}

/** Maayka: the story is locked for now, so the card shows a store-shaped placeholder and links the live test site. */
function MaaykaCard() {
  const c = { bg: "#17171a", ink: "#f2f2f4", muted: "#a3a3ab", border: "#2a2a2f" };
  return (
    <article className="flex flex-col rounded-2xl border p-8 sm:p-10" style={{ background: c.bg, color: c.ink, borderColor: c.border }} aria-label="Maayka n Mills, in progress">
      <Image src="/logos/maayka.webp" alt="Maayka n Mills" width={1160} height={196} className="h-7 w-auto self-start" />

      {/* Image placeholder: a browser frame with the store's layout in grey blocks, and a lock while the story is in progress. */}
      <div aria-hidden className="relative mt-6 overflow-hidden rounded-xl border border-[#2c2c32] bg-[#1d1d21]">
        <div className="flex h-7 items-center gap-1.5 border-b border-[#2c2c32] px-3">
          <i className="size-2 rounded-full bg-[#38383f]" />
          <i className="size-2 rounded-full bg-[#38383f]" />
          <i className="size-2 rounded-full bg-[#38383f]" />
        </div>
        <div className="space-y-2.5 p-4 opacity-70">
          <div className="flex items-center justify-between">
            <span className="h-2 w-16 rounded-sm bg-[#2e2e35]" />
            <span className="h-2 w-24 rounded-sm bg-[#2a2a30]" />
          </div>
          <div className="h-16 rounded-md bg-[#26262c]" />
          <div className="grid grid-cols-3 gap-2">
            <div className="aspect-[4/5] rounded-md bg-[#26262c]" />
            <div className="aspect-[4/5] rounded-md bg-[#26262c]" />
            <div className="aspect-[4/5] rounded-md bg-[#26262c]" />
          </div>
        </div>
        <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#3a3a42] bg-[#17171a]/90 text-[#c9c9d1]">
          <LockIcon />
        </span>
      </div>

      <div className="mt-auto pt-10">
        <p className="inline-flex items-center gap-2 text-xs tracking-widest whitespace-nowrap uppercase" style={{ color: c.muted }}>
          <LockIcon /> In progress
        </p>
        <h3 className="mt-4 text-3xl font-semibold tracking-tight">Maayka n Mills™</h3>
        <p className="mt-3 max-w-[34ch] text-base leading-relaxed" style={{ color: c.muted }}>
          A premium rural-to-urban (R2U) commerce marketplace for village-made goods, shaped with the founder from day one.
        </p>
        <div className="mt-8">
          <PrimaryCta href={MAAYKA_SITE} bg={c.ink} fg={c.bg}>Visit the website</PrimaryCta>
          <p className="mt-3 text-sm" style={{ color: c.muted }}>Private test site for now. Story coming soon.</p>
        </div>
      </div>
    </article>
  );
}

const fairmarqScreens = ["/work/fairmarq/breakdown.jpg", "/work/fairmarq/home.jpg", "/work/fairmarq/trends.jpg"];

/** Fairmarq: the earlier homepage band as a full-width card, with two CTAs. */
function FairmarqCard() {
  const c = { bg: "#0b0d0c", ink: "#f2f4f3", muted: "#9ba19d", line: "#2c312e", border: "#1e2220" };
  return (
    <article className="overflow-hidden rounded-2xl border lg:col-span-2" style={{ background: c.bg, color: c.ink, borderColor: c.border }}>
      <div className="grid gap-12 p-8 sm:p-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-6 lg:py-16">
        <div className="max-w-md">
          <p className="font-hand text-2xl" style={{ color: c.muted }}>self-initiated</p>
          <p className="mt-1 text-4xl font-bold tracking-tight">
            Fairmar<span className="text-[#19c37d]">q</span>
          </p>
          <h3 className="mt-6 font-serif text-3xl leading-tight">
            Money decisions are never just <em className="text-[#2fbf7f]">maths.</em>
          </h3>
          <p className="mt-5 leading-relaxed" style={{ color: c.muted }}>
            A decision-support app for people who send money home, travel or get paid from abroad. Built on the psychology of
            money decisions, from user interviews to a working app.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2 text-xs" style={{ color: c.muted }}>
            {["Fintech", "Decision support", "iOS · Android · Web", "Solo, with AI"].map((t) => (
              <li key={t} className="rounded-full border px-3 py-1.5" style={{ borderColor: "#232725" }}>{t}</li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            {/* Opens the app in an overlay on this page, as on the Fairmarq project page. */}
            <FairmarqTrigger
              className="group/cta inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ background: c.ink, color: c.bg }}
            >
              Try the app
              <span aria-hidden className="transition-transform group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5">↗</span>
            </FairmarqTrigger>
            <TextCta href="/work/fairmarq" {...c}>See the project</TextCta>
          </div>
        </div>

        {/* Three screens; hovering fans them out. Opens the app overlay, like the main CTA. */}
        <FairmarqTrigger
          label="Try the Fairmarq app"
          className="group relative mx-auto flex h-[340px] w-full max-w-[520px] items-center justify-center outline-offset-4 sm:h-[480px]"
        >
          {fairmarqScreens.map((src, i) => (
            <div
              key={src}
              className={`absolute w-[44%] overflow-hidden rounded-[28px] border border-[#2c312e] bg-[#151816] p-1.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] transition-transform duration-500 ease-out motion-reduce:transition-none ${
                i === 1
                  ? "z-10 w-[50%] group-hover:-translate-y-2"
                  : i === 0
                    ? "-translate-x-[58%] translate-y-6 -rotate-3 group-hover:-translate-x-[64%] group-hover:-rotate-6"
                    : "translate-x-[58%] translate-y-6 rotate-3 group-hover:translate-x-[64%] group-hover:rotate-6"
              }`}
            >
              <Image src={src} alt="" width={640} height={1387} className="rounded-[22px]" sizes="(min-width: 1024px) 260px, 45vw" />
            </div>
          ))}
        </FairmarqTrigger>
      </div>
      <FairmarqAppOverlay />
    </article>
  );
}

export function ProjectsShowcase() {
  return (
    <section id="work" aria-labelledby="projects" className="relative isolate scroll-mt-20 overflow-hidden pt-16 pb-4">
      <div className="mx-auto max-w-6xl px-6">
        <SectionIntro id="projects" tag="projects" title="Products you can try." />
        <div className="relative mt-10 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          {/* Faint crosshair grid behind the cards only (not the heading), full window width, fading out at the edges. */}
          <CrosshairGrid className="-inset-y-16 left-1/2 -z-10 h-[calc(100%+8rem)] w-screen -translate-x-1/2 text-foreground opacity-[0.28] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]" />
          <AmazonCard />
          <MaaykaCard />
          <FairmarqCard />
        </div>
      </div>
    </section>
  );
}
