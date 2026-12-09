import Image from "next/image";
import Link from "next/link";

// Projects you can try. Row 1: Amazon Listing (Dresma) wide on the left, Maayka on the right.
// Row 2: Fairmarq full width, in the look of its earlier homepage band (three stacked screens that fan out on hover).
// Cards are plain blocks with explicit CTAs (a card can't be one link when it holds several).
// CTA order everywhere: Try the prototype (the one filled button), See the project, Read the case study.

const AMAZON_PROTOTYPE = "/prototype/marketplace";
const FAIRMARQ_APP = "https://fairmarq.vercel.app/";

/** Thin wavy lines, generated once, very faint behind the section. */
function WaveLines({ className }: { className: string }) {
  const paths = Array.from({ length: 46 }, (_, i) => {
    const y = i * 14;
    const amp = 16 + (i % 7) * 1.5;
    const shift = i * 9;
    let d = `M -60 ${y}`;
    for (let x = -60; x <= 1500; x += 120) {
      const up = Math.floor((x + shift) / 120) % 2 === 0 ? -1 : 1;
      d += ` Q ${x + 60} ${y + up * amp} ${x + 120} ${y}`;
    }
    return d;
  });
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ))}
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
      className="group/cta inline-flex items-center gap-2 text-sm underline underline-offset-[6px] transition-colors hover:[color:var(--ink)] hover:[text-decoration-color:var(--ink)]"
      style={{ color: muted, textDecorationColor: line, ["--ink" as string]: ink }}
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

/** Amazon Listing: logo, line, three CTAs, then the catalogue page on a laptop. */
function AmazonCard() {
  const c = { bg: "#121110", ink: "#f2efe9", muted: "#a8a29a", line: "#3a3631", border: "#2a2723" };
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border" style={{ background: c.bg, color: c.ink, borderColor: c.border }}>
      <div className="p-8 sm:p-10">
        {/* Dresma wordmark, turned light for the dark card. */}
        <Image src="/logos/dresma-wordmark.svg" alt="Dresma" width={441} height={139} className="h-7 w-auto invert" />
        <h3 className="mt-8 text-3xl font-semibold tracking-tight">Amazon Listing</h3>
        <p className="mt-3 max-w-[46ch] text-base leading-relaxed" style={{ color: c.muted }}>
          Score every listing in a catalog, fix the gaps with AI, and publish nothing until the seller says yes.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <PrimaryCta href={AMAZON_PROTOTYPE} bg={c.ink} fg={c.bg}>Try the prototype</PrimaryCta>
          <TextCta href="/work/amazon-listing" {...c}>See the project</TextCta>
          <TextCta href="/work/ai-marketplace-listing" {...c}>Read the case study</TextCta>
        </div>
      </div>

      {/* Simple browser frame, as on the project page: three dots, then a zoomed crop of the catalogue
          (listing health, recommendations, listings) so it reads at card size. Lifts a little on hover. */}
      <div className="mt-auto px-8 pb-10 sm:px-10">
        <div className="overflow-hidden rounded-xl border border-[#2f2c28] bg-[#1a1917] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none">
          <div className="flex h-8 items-center gap-1.5 border-b border-[#2f2c28] px-3.5" aria-hidden>
            <i className="size-2.5 rounded-full bg-[#3a3732]" />
            <i className="size-2.5 rounded-full bg-[#3a3732]" />
            <i className="size-2.5 rounded-full bg-[#3a3732]" />
          </div>
          <Image
            src="/work/amazon-listing/catalogue-health.webp"
            alt="Amazon Listing catalogue: listings by score, catalog score 30 with room to reach 76, and the listings that need work"
            width={2000}
            height={1000}
            sizes="(min-width: 1024px) 640px, 90vw"
          />
        </div>
      </div>
    </article>
  );
}

/** Maayka: locked for now, logo and a short line with plenty of space. */
function MaaykaCard() {
  const c = { bg: "#17171a", ink: "#f2f2f4", muted: "#a3a3ab", border: "#2a2a2f" };
  return (
    <article className="flex flex-col rounded-2xl border p-8 sm:p-10" style={{ background: c.bg, color: c.ink, borderColor: c.border }} aria-label="Maayka n Mills, in progress">
      <Image src="/logos/maayka.webp" alt="Maayka n Mills" width={1160} height={196} className="h-8 w-auto self-start" />
      <div className="mt-auto pt-24">
        <p className="inline-flex items-center gap-2 text-xs tracking-widest uppercase" style={{ color: c.muted }}>
          <LockIcon /> In progress
        </p>
        <h3 className="mt-4 text-3xl font-semibold tracking-tight">Maayka n Mills™</h3>
        <p className="mt-3 max-w-[34ch] text-base leading-relaxed" style={{ color: c.muted }}>
          A premium rural-to-urban (R2U) commerce marketplace for village-made goods, shaped with the founder from day one.
        </p>
        <p className="mt-8 text-sm" style={{ color: c.muted }}>Coming soon</p>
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
            <PrimaryCta href={FAIRMARQ_APP} bg={c.ink} fg={c.bg}>Try the app</PrimaryCta>
            <TextCta href="/work/fairmarq" {...c}>See the project</TextCta>
          </div>
        </div>

        {/* Three screens; hovering fans them out. Links to the project page. */}
        <Link
          href="/work/fairmarq"
          aria-label="Fairmarq: see the project"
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
        </Link>
      </div>
    </article>
  );
}

export function ProjectsShowcase() {
  return (
    <section aria-labelledby="projects" className="relative isolate overflow-hidden pt-16 pb-4">
      {/* Faint wave lines across the section, fading out at the edges. */}
      <WaveLines className="-z-10 text-foreground opacity-[0.14] [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_90%)]" />

      <div className="mx-auto max-w-6xl px-6">
        <h2 id="projects" className="font-hand text-2xl text-brand">projects you can try</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <AmazonCard />
          <MaaykaCard />
          <FairmarqCard />
        </div>
      </div>
    </section>
  );
}
