import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { orderedCaseStudies } from "@/lib/projects";
import { ProjectRow } from "@/components/project-row";
import { ProjectsShowcase } from "@/components/projects-showcase";
import { SectionIntro } from "@/components/section-intro";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  description: "Products you can try and case studies in AI-powered product design for e-commerce teams, plus a self-initiated fintech app.",
  path: "/work",
});

export default function WorkPage() {
  return (
    <div className="reveal">
      <div className="mx-auto max-w-6xl px-6 pt-14">
        <Link href="/" className="text-sm text-muted hover:text-foreground">
          ← Back to home
        </Link>
        <p className="mt-6 font-hand text-2xl text-brand">work</p>
        <h1 className="max-w-3xl font-serif text-5xl leading-tight sm:text-6xl">
          Selected work, from live products to in-depth case studies.
        </h1>
      </div>

      {/* The same two sections, with the same names, as the homepage. */}
      <ProjectsShowcase />

      <section aria-labelledby="case-studies" className="mx-auto max-w-6xl px-6 pt-28">
        <SectionIntro id="case-studies" tag="case studies" title="From research to measurable outcomes." />
        <ol className="mt-10">
          {orderedCaseStudies().map((project, i) => (
            <ProjectRow key={project.slug} project={project} index={i} />
          ))}
        </ol>
      </section>
    </div>
  );
}
