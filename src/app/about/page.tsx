import type { Metadata } from "next";
import Image from "next/image";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { TwinkleSquares } from "@/components/twinkle-squares";

// About, in the homepage's style (2026-12): intro, "How I think" (beliefs, questions, process; moved here from the
// homepage), experience, lessons and writing. Wording is the user's own, unchanged from the earlier About and homepage.
export const metadata: Metadata = pageMetadata({
  title: "About",
  description: `About ${site.name}: how I think, experience, lessons from 10+ years of product design, and writing.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      {/* ── Intro: words left, photo right (the homepage hero's grid, mirrored) ── */}
      <section className="mx-auto max-w-6xl px-6 pt-20 sm:pt-28">
        {/* Phone: one column. Tablet and small laptops (to 1279px): headline across, then text beside a smaller photo,
            so the headline never breaks mid-sentence. 1280+: words left, photo right, bottoms aligned. */}
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-x-16">
          <div className="md:col-span-2 xl:col-span-1">
            <p className="font-hand text-2xl text-foreground">about me</p>
            <h1 className="mt-4 text-[2.6rem] leading-[1.03] font-semibold tracking-[-0.04em] sm:text-[4rem]">
              {/* Each sentence on its own line, so "A" never sits alone at the end of the first */}
              <span className="block">An observer by nature.</span>{" "}
              <span className="block font-normal text-foreground/70 italic">A thinker by instinct.</span>
            </h1>
          </div>
          <div className="md:col-start-1">
            <div className="max-w-[56ch] space-y-4 text-base leading-relaxed text-muted">
              <p>
                From research and front-end development to leading product design, the constant has been solving real
                problems through thoughtful, outcome-driven design.
              </p>
              <p>
                I value empathy and transparent collaboration. They help teams align on what matters and create products
                that serve both the people who use them and the organisations that build them.
              </p>
            </div>
            {/* Same pair and style as the homepage hero: a way to act right after reading who I am */}
            <p className="mt-10 flex gap-7 text-sm font-medium">
              <a href={`mailto:${site.email}`} className="group/a inline-flex items-center gap-1.5 transition-colors hover:text-brand">
                <span className="decoration-[1.5px] underline-offset-[6px] group-hover/a:underline">Let’s talk</span>
                <span aria-hidden className="transition-transform group-hover/a:translate-x-1">→</span>
              </a>
              {site.resume && (
                <a href={site.resume} target="_blank" rel="noreferrer" className="group/a inline-flex items-center gap-1.5 transition-colors hover:text-brand">
                  <span className="decoration-[1.5px] underline-offset-[6px] group-hover/a:underline">View resume</span>
                  <span aria-hidden className="transition-transform group-hover/a:translate-x-0.5 group-hover/a:-translate-y-0.5">↗</span>
                </a>
              )}
            </p>
          </div>
          {/* Kept as is: black and white at rest, the colour photo fades in on hover */}
          <div className="group relative w-full max-w-xs overflow-hidden rounded-2xl bg-[#111] max-md:mt-4 md:col-start-2 md:row-start-2 md:self-start xl:row-span-2 xl:row-start-1 xl:self-end">
            <Image src="/about/my-photo-bw.webp" alt="Portrait of Tushar Hudkar" width={1200} height={1600} sizes="320px" quality={85} priority className="block w-full" />
            <Image
              src="/about/my-photo-colour.webp"
              alt=""
              width={1200}
              height={1600}
              sizes="320px"
              quality={85}
              className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100"
            />
          </div>
        </div>
      </section>

      {/* ── How I think: the homepage's "More on how I think →" lands here ── */}
      <section aria-labelledby="think" className="pt-32 lg:pt-40">
        {/* The anchor sits on the label, so the link lands with "how i think" 48px under the header */}
        <div id="how-i-think" className="mx-auto max-w-6xl scroll-mt-28 px-6">
          <SectionLabel id="think" title="how i think" line="What I believe, what I keep asking, and how I work" />

          {/* Beliefs: the big quote now closes the homepage, so here it's the list alone */}
          <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
            <h3 className="text-2xl font-semibold tracking-tight">What I believe about design</h3>
            <ul className="divide-y divide-line">
              {beliefs.map((b) => (
                <li key={b} className="py-5 first:pt-0 last:pb-0">
                  <p className="text-lg leading-relaxed">{b}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-14 grid gap-8 border-t border-line pt-14 sm:mt-20 sm:pt-20 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
            <h3 className="text-2xl font-semibold tracking-tight">The questions I keep asking myself</h3>
            <ol className="space-y-6">
              {questions.map((q, i) => (
                <li key={q} className="flex gap-5">
                  <span aria-hidden className="pt-1.5 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <p className="text-lg leading-relaxed">{q}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Process: all six at once on the dark dotted band (the homepage showed one at a time) */}
        <div className="dark-scope relative isolate mt-24 overflow-hidden bg-background text-foreground">
          <div aria-hidden className="absolute inset-0 -z-10">
            <TwinkleSquares />
          </div>
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
            <h3 className="text-2xl font-semibold tracking-tight">The process</h3>
            <p className="mt-1 text-sm text-muted">Six steps, from discovery to validation</p>
            <ol className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="border-t border-line pt-6">
                  <p className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-3 text-xl leading-tight font-medium">{s.title}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted italic">{s.detail}</p>
                  {/* Your real example line goes here later; hidden until written */}
                  {s.example && <p className="mt-4 text-sm leading-relaxed">{s.example}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Experience ── */}
      <section aria-labelledby="experience" className="mx-auto max-w-6xl px-6 pt-32 lg:pt-40">
        <SectionLabel id="experience" title="experience" line="10+ years, from research and front-end to leading product design" />
        <ol className="mt-8">
          {experience.map((job) => (
            <li key={job.company} className="grid gap-6 border-t border-line py-10 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
              <div>
                <p className="font-mono text-xs text-muted">{job.period}</p>
                <p className="mt-3 flex flex-wrap items-center gap-2.5 text-xl font-medium tracking-tight">
                  {job.company}
                  {job.freelance && <span className="rounded-full border border-line px-2 py-0.5 text-xs font-normal tracking-normal text-muted">Freelance</span>}
                </p>
                <p className="mt-1 text-muted">{job.role}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-widest text-muted uppercase">{job.label}</p>
                <Points items={job.points} />
                {job.impact && (
                  <>
                    <p className="mt-8 text-[11px] font-medium tracking-widest text-muted uppercase">Business impact</p>
                    <Points items={job.impact} />
                  </>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Lessons ── */}
      <section aria-labelledby="lessons" className="mx-auto max-w-6xl px-6 pt-32 lg:pt-40">
        <SectionLabel id="lessons" title="what experience has taught me" />
        <ol className="mt-8 grid gap-x-16 sm:grid-cols-2">
          {lessons.map((l, i) => (
            <li key={l.title} className="border-t border-line py-8">
              <p className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-3 text-xl leading-snug font-medium tracking-tight">{l.title}</p>
              <p className="mt-3 leading-relaxed text-muted">{l.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Writing: rows like the homepage's case studies ── */}
      <section id="writing" aria-labelledby="writing-h" className="mx-auto max-w-6xl scroll-mt-16 px-6 pt-32 pb-8 lg:pt-40">
        <SectionLabel id="writing-h" title="writing" line="On Medium" />
        <ul className="mt-6 sm:mt-4">
          {writing.map((w) => (
            <li key={w.title} className="border-y border-transparent transition-colors duration-300 hover:border-line motion-reduce:transition-none">
              <a href={w.url} target="_blank" rel="noreferrer" className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 py-8 sm:py-10">
                <span className="text-xl font-medium tracking-tight transition-[translate] duration-300 group-hover:translate-x-1 motion-reduce:transition-none sm:text-2xl">
                  {w.title}
                </span>
                <span aria-hidden className="flex items-center gap-1.5 text-sm font-medium text-muted">
                  <span className="hidden text-brand decoration-[1.5px] underline-offset-[6px] opacity-0 transition-opacity duration-300 group-hover:underline group-hover:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:inline">
                    Read on Medium
                  </span>
                  <span className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand">↗</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** The homepage's section label: the "say hello" hand in ink, with what it holds below. */
function SectionLabel({ id, title, line }: { id: string; title: string; line?: string }) {
  return (
    <div>
      <h2 id={id} className="font-hand text-2xl text-foreground">{title}</h2>
      {line && <p className="mt-1 text-sm text-muted">{line}</p>}
    </div>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-muted">
      {items.map((pt) => (
        <li key={pt}>{pt}</li>
      ))}
    </ul>
  );
}

const beliefs = [
  "Observation is the biggest tool.",
  "Language is more important than structure.",
  "Breaking rules while keeping the harmony — that's what excites me most about design.",
  "UX isn't always about making things easy — sometimes the simplest design can ruin the essence of the product.",
  "Fast doesn't always mean right. Embrace the uncertainty — dig a little, give it a thought, and you'll surprise yourself.",
];

const questions = [
  "Do I direct users to follow a certain path — or do the users guide me to make it?",
  "Do I make users think, or do I make them feel?",
  "Did I spend enough time with my solution without the designer's lens — just as a consumer?",
];

// `example`: one real line per step, written by Tushar later (e.g. "On Amazon Listing: …").
const steps: { title: string; detail: string; example?: string }[] = [
  { title: "Strategy & Discovery", detail: "Stakeholder alignment · Research · AI-assisted research synthesis" },
  { title: "Scope & Prioritize", detail: "Problem framing · User value · Success metrics" },
  { title: "Architecture & Flows", detail: "IA · User journeys · Workflow mapping · Interaction models" },
  { title: "Explore & Prototype", detail: "Design exploration · AI-assisted ideation · Rapid prototyping" },
  { title: "Build & Collaborate", detail: "Design systems · Visual design · Engineering collaboration" },
  { title: "Validate & Evolve", detail: "Usability testing · User feedback · Product analytics" },
];

const lessons = [
  {
    title: "Think like a founder",
    detail:
      "Building products for the long term requires a founder’s mindset. Understanding business goals, challenging assumptions, and engaging deeply with stakeholders are just as important as understanding user needs.",
  },
  {
    title: "Understand the difference between B2C and B2B",
    detail:
      "B2C products often allow faster iterations through frequent customer feedback. B2B products demand a stronger foundation in business needs, workflows, and value creation before meaningful iterations can happen.",
  },
  {
    title: "Simplify the experience, not the system",
    detail:
      "Breaking complex tasks into simple, step-by-step interactions can make products easier to use. But simplicity at the interface level must be balanced with scalability and operational efficiency behind the scenes.",
  },
  {
    title: "Design for the ecosystem, not just the journey",
    detail:
      "Moving users from one environment to another is rarely straightforward. Optimizing a single journey in isolation can create friction elsewhere, so design decisions must account for the broader product ecosystem.",
  },
];

const experience: { period: string; role: string; company: string; freelance?: boolean; label: string; points: string[]; impact?: string[] }[] = [
  {
    period: "Nov 2025 – Present",
    role: "Senior Product Design Consultant",
    company: "Maayka",
    freelance: true,
    label: "Role",
    points: [
      "Led user research and interviews for a premium Rural-to-Urban (R2U) commerce marketplace, to understand the target market and shape the product direction.",
      "Partnered with the founders and team on business strategy, identifying where design can drive growth and trust.",
      "Developed product concepts from research insights, from early ideas to design direction.",
    ],
  },
  {
    period: "Dec 2021 – Mar 2025",
    role: "Senior Product Designer",
    company: "Dresma",
    label: "Product impact",
    points: [
      "Amazon Listing platform: activation up from 28% to 64% and monthly retention from 25% to 46%, growing active users from 255 to 872 in seven months.",
      "Design Studio: activated users grew from 120 to 1,710.",
    ],
    impact: ["Platform users up about 45% (Oct–Dec 2022 to Sep–Nov 2024).", "Conversion up from 0.8% to 1.4% (Sep 2023 – Nov 2024)."],
  },
  {
    period: "Sep 2021 – Nov 2021",
    role: "Senior UX Engineer",
    company: "Codvo.ai",
    freelance: true,
    label: "Role",
    points: [
      "Researched, designed and tested a hiring platform built for engineers and software developers.",
      "Designed the first phase of an employee management system, with a Figma component library for consistency.",
    ],
  },
  {
    period: "May 2018 – Aug 2021",
    role: "Senior UX Designer",
    company: "Angara Ecommerce",
    label: "Business impact",
    points: [
      "Raised conversion from ~1.5% to ~2.5% across key journeys, varying with seasonal and festival peaks.",
      "Reduced cart abandonment from 70–75% to 50–55% by redesigning cart and checkout.",
      "Increased average session duration from 2–3 to 4–5 minutes.",
    ],
  },
  {
    period: "Dec 2016 – Apr 2018",
    role: "UX Designer & Front-End Developer",
    company: "Foodraveller",
    label: "Role",
    points: [
      "Designed and built the complete UI for a responsive web app, from research and wireframes to front-end code.",
      "Designed gamification features to drive user engagement.",
      "Built to WCAG accessibility standards with cross-browser support.",
      "Used analytics and qualitative testing to guide design decisions.",
    ],
  },
  {
    period: "Sep 2015 – Dec 2016",
    role: "UX Researcher & Front-End Developer",
    company: "Onething Design",
    label: "Role",
    points: [
      "Worked on client projects at a UX design agency, covering the full product design process.",
      "User research through observation and interviews, concept design, and front-end builds in JavaScript and CSS frameworks.",
    ],
  },
];

const writing = [
  {
    title: "Human cognition and its effect on design",
    url: "https://medium.com/muzli-design-inspiration/human-cognition-and-its-effect-on-design-ed23cfff7f18",
  },
  {
    title: "How can we bring empathy into our design process?",
    url: "https://medium.com/muzli-design-inspiration/how-can-we-bring-empathy-in-our-design-process-43fa717ec235",
  },
];
