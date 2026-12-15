import { Fragment } from "react";
import { companies, site } from "@/lib/site";
import "./hero.css";

/** Homepage hero: who I am on the left (name, details, ways to act), what I do on the right (the headline). */
export function Hero() {
  // ── Hero: who I am on the left, what I do on the right ──
  return (
    <section className="mx-auto max-w-6xl px-6 pt-20 pb-24 sm:pt-28 lg:pb-32">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
        <div className="hero-fade lg:pt-[3px] xl:pt-[5px]" style={{ animationDelay: "450ms" }}>
          {/* Same type as the header wordmark (lowercase, bold, same sizes) so the name reads as one mark when it moves up;
              ink here, green in the header. Lowercase is CSS only, so screen readers still get "Tushar Hudkar". */}
          <p id="hero-name" className="font-serif text-lg leading-none font-bold whitespace-nowrap lowercase min-[400px]:text-xl">Tushar Hudkar</p>
          {/* Tablet (768–1023): the three details sit in one row instead of a tall column beside empty space */}
          <dl className="mt-8 space-y-6 text-sm md:grid md:grid-cols-3 md:gap-8 md:space-y-0 lg:block lg:space-y-6">
            <Item label="Worked with">
              <span className="lg:whitespace-nowrap">{companies.map((c) => c.name.replace(/ /g, "\u00a0")).join(" · ")}</span>
            </Item>
            <Item label="Currently">Senior Product Design Consultant · Freelance</Item>
            <div>
              <dt className="flex items-center gap-2 text-[11px] font-medium tracking-widest text-muted uppercase">
                <span aria-hidden className="size-1.5 rounded-full bg-brand" />
                Open to
              </dt>
              <dd className="mt-1.5 leading-relaxed">
                <ul className="space-y-0.5">
                  {site.openTo.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          {/* A way to act, right where interest peaks */}
          <p className="mt-11 flex gap-7 text-sm font-medium">
            <a href={`mailto:${site.email}`} className="group/a inline-flex items-center gap-1.5 transition-colors hover:text-brand">
              <span className="decoration-[1.5px] underline-offset-[6px] group-hover/a:underline">Let’s talk</span>
              <span aria-hidden className="transition-transform group-hover/a:translate-x-1">→</span>
            </a>
            <a href={site.resume} target="_blank" rel="noreferrer" className="group/a inline-flex items-center gap-1.5 transition-colors hover:text-brand">
              <span className="decoration-[1.5px] underline-offset-[6px] group-hover/a:underline">Resume</span>
              <span aria-hidden className="transition-transform group-hover/a:translate-x-0.5 group-hover/a:-translate-y-0.5">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>

        <div className="max-lg:order-first">
          {/* Each word rises out of its own line mask, one after another */}
          <h1 className="text-[2.6rem] leading-[1.03] font-semibold tracking-[-0.04em] sm:text-[4rem] xl:text-[4.5rem]" aria-label="I design products people understand — and systems that last.">
            {WORDS.map((w, i) => (
              <Fragment key={i}>
                <span aria-hidden className="hero-mask">
                  <span className={`hero-word ${w === "understand" ? "text-brand" : ""}`} style={{ animationDelay: `${i * 45}ms` }}>
                    {w}
                  </span>
                </span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="hero-fade mt-8 max-w-[56ch] text-base leading-relaxed text-muted" style={{ animationDelay: "550ms" }}>
            10+ years designing user-centered digital products and SaaS platforms for web and mobile — turning complex
            B2B and B2C products into experiences that drive real outcomes.
          </p>
        </div>
      </div>
    </section>
  );
}

const WORDS = ["I", "design", "products", "people", "understand", "—", "and", "systems", "that\u00a0last."];

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-medium tracking-widest text-muted uppercase">{label}</dt>
      <dd className="mt-1.5 leading-relaxed">{children}</dd>
    </div>
  );
}
