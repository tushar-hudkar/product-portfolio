import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GithubSlugger from "github-slugger";
import { Figure } from "@/components/figure";
import { Toc } from "@/components/toc";
import { getNextProject, getProject, projects } from "@/lib/projects";
import { pageMetadata } from "@/lib/metadata";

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
  const next = getNextProject(slug);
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
        <Link href="/work" className="text-sm text-muted hover:text-foreground">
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
          {project.highlight && !project.hideHeroHighlight && (
            <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className="font-serif text-3xl whitespace-nowrap text-brand sm:text-4xl">{project.highlight.value}</p>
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

      <nav aria-label="Next case study" className="mx-auto mt-32 max-w-6xl px-6">
        <Link
          href={`/work/${next.slug}`}
          className="group grid gap-4 rounded-lg bg-surface p-8 transition-colors hover:bg-[#e1e5eb] sm:p-12"
        >
          <p className="font-hand text-2xl text-brand">next case study</p>
          <p className="font-serif text-3xl leading-tight sm:text-5xl">
            {next.cardTitle ?? next.title}{" "}
            <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
          </p>
          <p className="max-w-2xl text-muted">{next.summary}</p>
        </Link>
      </nav>
    </article>
  );
}
