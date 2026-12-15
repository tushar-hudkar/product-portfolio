import Link from "next/link";
import { orderedCaseStudies } from "@/lib/projects";

/** The case study index: a quiet list, the result on each row, topics on hover.  */
export function CaseStudyIndex() {
  const cases = orderedCaseStudies();
  return (
    <section id="case-studies" aria-labelledby="cases" className="mx-auto max-w-6xl px-6 pt-32">
      <div>
        <h2 id="cases" className="font-hand text-2xl text-foreground">
          case studies
        </h2>
        <p className="mt-1 text-sm text-muted">The product thinking behind the work</p>
      </div>
      {/* Hovering a row softens the other titles only (results, years and lines stay as they are). */}
      {/* No resting rules: a row shows its top and bottom line only while hovered (transparent otherwise, so nothing shifts). */}
      <ul className="group/list mt-6 sm:mt-4">
        {cases.map((p) => (
          <li key={p.slug} className="border-y border-transparent transition-colors duration-300 hover:border-line motion-reduce:transition-none">
            <Link
              href={`/work/${p.slug}`}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 py-8 transition-colors sm:py-10"
            >
              {/* Three lines from the left edge: year (+ topics on hover), the case study, its result. The top line is
                  always there (the year), so space above and below is equal at rest and on hover; nothing moves. */}
              <span className="transition-[translate] duration-300 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none">
                <span className="mb-2 block text-xs whitespace-nowrap text-muted">
                  <span className="font-mono">{p.year}</span>
                  {/* Topics fade in after the year, only on devices that can hover. */}
                  <span className="hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:inline">
                    {p.tags.map((t) => (
                      <span key={t}>
                        <span aria-hidden className="mx-2">·</span>
                        {t}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="block text-xl font-medium tracking-tight transition-opacity duration-300 [ul:hover_a:not(:hover)_&]:opacity-80 motion-reduce:transition-none sm:text-2xl">{p.cardTitle ?? p.title}</span>
                {p.highlight && (
                  <span className="mt-2 block text-sm text-muted">
                    <span className={`font-medium ${p.highlight.neutral ? "text-muted" : "text-brand"}`}>{p.highlight.value}</span> {p.highlight.label.toLowerCase()}
                  </span>
                )}
              </span>
              {/* Same CTA style as "Let's talk" / "See the project": medium, green + underline on hover, arrow nudges. */}
              <span aria-hidden className="flex items-center gap-1.5 text-sm font-medium text-muted">
                <span className="hidden text-brand decoration-[1.5px] underline-offset-[6px] opacity-0 transition-opacity duration-300 group-hover:underline group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:inline">
                  Read the case study
                </span>
                <span className="transition-transform group-hover:translate-x-1 group-hover:text-brand">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
