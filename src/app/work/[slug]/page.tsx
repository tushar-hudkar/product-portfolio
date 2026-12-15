import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GithubSlugger from "github-slugger";
import { Figure } from "@/components/figure";
import { Toc } from "@/components/toc";
import { getProject, projects } from "@/lib/projects";
import { BackToTop } from "@/components/back-to-top";
import { PrototypeFab } from "@/components/prototype-fab";
import { WorkNav } from "@/components/work-nav";
import { pageMetadata } from "@/lib/metadata";
import { FlowE, FlowEVertical } from "@/components/case-studies/listing-flow";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return pageMetadata({
    title: project.shortTitle,
    description: project.summary,
    path: `/work/${slug}`,
    images: [project.cover],
  });
}

// Section list for the contents sidebar; ids match rehype-slug's output.
function getSections(slug: string) {
  const source = fs.readFileSync(
    path.join(process.cwd(), "src/content/work", `${slug}.mdx`),
    "utf8",
  );
  const slugger = new GithubSlugger();
  return [...source.matchAll(/^## (.+)$/gm)].map((m) => {
    const text = m[1].trim();
    return { id: slugger.slug(text), text };
  });
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const { default: Content } = await import(`@/content/work/${slug}.mdx`);
  const sections = getSections(slug);
  const impactId = sections.find((s) => s.text === project.highlight?.section)?.id;

  const facts = [
    // Company, year and platform already sit above the title, so they aren't repeated here.
    { label: "Role", value: project.role },
    { label: "Timeline", value: project.timeline },
    { label: "Collaboration", value: project.team },
  ].filter((f) => f.value);
  // Facts on a 12-column grid: Role, Timeline and Collaboration, with Links pinned to the right.
  const span: Record<string, string> = {
    Role: "lg:col-span-4",
    Timeline: "lg:col-span-3",
    Collaboration: "lg:col-span-3",
  };

  return (
    <article className="cs-page">
      <header className="reveal mx-auto max-w-6xl px-6 pt-14">
        <Link href="/#case-studies" className="text-sm text-muted hover:text-foreground">
          ← All case studies
        </Link>
        {/* Headline and intro run the full width on every case study. The key metric sits under the intro as one
            plain line, not a card beside the title: a card squeezed long titles into 6–8 lines. */}
        <div className="mt-10">
          <p className="flex flex-wrap items-center gap-2 text-xs tracking-widest text-muted uppercase">
            <span className="inline-flex items-center gap-1.5 text-brand">
              <span className="size-1.5 rounded-full bg-brand" />
              {project.company}
            </span>
            {project.headline && <span className="hidden sm:inline">· {project.shortTitle}</span>}
            <span>· {project.year} · {project.platform}</span>
          </p>
          <h1 className="mt-5 font-serif text-4xl leading-[1.05] text-balance sm:text-6xl">{project.headline ?? project.title}</h1>
          {!project.hideHeroSummary && (
            <p className="mt-6 text-xl leading-[1.6] text-pretty text-foreground/75">{project.intro ?? project.summary}</p>
          )}
          {/* What kind of work this is, at a glance (moved here from the old homepage cards). */}
          <ul aria-label="Topics" className="mt-6 flex flex-wrap gap-2">
            {project.tags.map((t) => (
              <li key={t} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">
                {t}
              </li>
            ))}
          </ul>
          {project.highlight && !project.hideHeroHighlight && (
            <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className={`font-serif text-3xl whitespace-nowrap sm:text-4xl ${project.highlight.neutral ? "text-foreground" : "text-brand"}`}>{project.highlight.value}</p>
              <p className="text-base text-foreground/75">{project.highlight.label}</p>
              {impactId && (
                <a
                  href={`#${impactId}`}
                  className="text-base text-foreground underline decoration-line underline-offset-4 transition-colors hover:decoration-foreground"
                >
                  See the impact data ↓
                </a>
              )}
            </div>
          )}
        </div>

        {/* Facts as one slim line under the summary, not a box: role, time, team and links at a glance. */}
        <dl className="mt-12 grid gap-x-10 gap-y-5 border-y border-line py-6 sm:grid-cols-2 lg:grid-cols-12">
          {facts.map((f) => (
            <div key={f.label} className={span[f.label]}>
              <dt className="text-xs tracking-widest text-muted uppercase">{f.label}</dt>
              <dd className="mt-1.5 text-[0.95rem] leading-relaxed">{f.value}</dd>
            </div>
          ))}
          {(project.link || project.figma || project.prototype) && (
            <div className="lg:col-span-2 lg:justify-self-end">
              <dt className="text-xs tracking-widest text-muted uppercase">Links</dt>
              <dd className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
                {project.link && (
                  <a href={project.link} target="_blank" rel="noreferrer" className="text-foreground underline decoration-line underline-offset-4 hover:decoration-foreground">
                    Web app ↗
                  </a>
                )}
                {project.prototype && (
                  <a href={project.prototype} className="font-medium whitespace-nowrap text-foreground underline decoration-line underline-offset-4 hover:decoration-foreground">
                    Working prototype →
                  </a>
                )}
                {project.figma && (
                  <a href={project.figma} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
                    Figma file ↗
                  </a>
                )}
              </dd>
            </div>
          )}
        </dl>

        {!project.hideHeroCover && (
          <Figure src={project.cover} alt={`${project.shortTitle} — hero screen`} tone={project.coverTone} priority />
        )}
        {/* Listing case study: the system flow is the cover (it was this case study's visual on the old homepage card).
            Wide flow from 1024px. */}
        {slug === "ai-marketplace-listing" && (
          <figure className="mt-12 hidden lg:block" aria-label="Listing intelligence: how sources, preparation, the AI engine and checks lead to marketplace-ready listings">
            <figcaption className="text-xs tracking-widest text-muted uppercase">Listing intelligence — maps · writes · scores</figcaption>
            <div className="mt-5 border-y border-line">
              <FlowE />
            </div>
          </figure>
        )}
        {/* Below 1024px the vertical flow is ~1,600px tall, a wall before "Problem". So it folds behind one line and
            opens on tap; nothing is lost, and the story starts right away. */}
        {slug === "ai-marketplace-listing" && (
          <details className="group mt-10 border-b border-line pb-6 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xs tracking-widest text-muted uppercase [&::-webkit-details-marker]:hidden">
              <span>Listing intelligence — maps · writes · scores</span>
              <span className="shrink-0 text-sm tracking-normal normal-case text-foreground">
                <span className="group-open:hidden">See the flow ↓</span>
                <span className="hidden group-open:inline">Hide ↑</span>
              </span>
            </summary>
            <div className="mx-auto mt-6 max-w-[340px]">
              <FlowEVertical />
            </div>
          </details>
        )}
      </header>

      <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 pt-24 pb-8">
            <Toc items={sections} />
          </div>
        </aside>
        <div className="cs-body min-w-0">
          <Content />
        </div>
      </div>

      <WorkNav current={slug} />
      <BackToTop />
      {/* The listing case study has a working product: a floating way into it while reading (as on its project page). */}
      {slug === "ai-marketplace-listing" && <PrototypeFab href="/prototype/marketplace" />}
    </article>
  );
}
