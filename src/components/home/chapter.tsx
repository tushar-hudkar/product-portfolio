import Link from "next/link";

// Homepage: one full-width project chapter (title + line + links, then the visual).
type L = { href: string; label: string; external?: boolean; primary?: boolean };

export function Chapter({
  title,
  meta,
  line,
  links,
  children,
  lead,
  first,
}: {
  n?: string; // no longer shown
  title: string;
  meta: string;
  line: string;
  links: L[];
  children?: React.ReactNode;
  /** A primary action that isn't a plain link (e.g. one that opens an overlay); shown first. */
  lead?: React.ReactNode;
  fairmarq?: boolean;
  /** The first chapter sits right under the section label: no rule above it. */
  first?: boolean;
}) {
  return (
    <article className="mx-auto max-w-6xl px-6 pt-14 pb-10">
      <div className={`grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 ${first ? "" : "lg:pt-8"}`}>
        <div>
          <h3 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">{title}</h3>
        </div>
        <div>
          <p className="text-sm text-muted">{meta}</p>
          <p className="mt-2 max-w-[48ch] text-lg leading-relaxed">{line}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {lead}
            {links.map((l) =>
              l.primary ? (
                <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors duration-300 ease-out hover:bg-brand motion-reduce:transition-none">
                  {l.label} <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <ChapterLink
                  key={l.label}
                  href={l.href}
                  external={l.external}
                  className="group/a inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-brand"
                >
                  {/* Same style as the hero's "Let's talk" / "Resume": dark, medium, underline + green on hover. */}
                  <span className="decoration-[1.5px] underline-offset-[6px] group-hover/a:underline">{l.label}</span>
                  <span
                    aria-hidden
                    className={`transition-transform ${l.external ? "group-hover/a:translate-x-0.5 group-hover/a:-translate-y-0.5" : "group-hover/a:translate-x-1"}`}
                  >
                    {l.external ? "↗" : "→"}
                  </span>
                </ChapterLink>
              ),
            )}
          </div>
        </div>
      </div>
      {children && <div className="mt-10">{children}</div>}
    </article>
  );
}

/** Internal links go through next/link (client-side navigation); external ones open in a new tab. */
function ChapterLink({ href, external, className, children }: { href: string; external?: boolean; className: string; children: React.ReactNode }) {
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
