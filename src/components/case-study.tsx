import type { ReactNode } from "react";

/** Big-number impact callouts. */
export function Metrics({
  items,
}: {
  items: { value: string; label: string }[];
}) {
  return (
    <div className={`my-10 grid gap-3 ${items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
      {items.map((m) => (
        <div key={m.label} className="rounded-lg bg-brand/10 p-6">
          <p className="font-serif text-2xl whitespace-nowrap text-brand">{m.value}</p>
          <p className="mt-1 text-sm text-foreground/75">{m.label}</p>
        </div>
      ))}
    </div>
  );
}

/** Highlighted insight, question or "How might we": a straight green rule and the question set large, no box. */
export function Callout({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <aside className="my-12 border-l-2 border-brand py-1 pl-6 sm:pl-8">
      {label && (
        <p className="mb-3 text-xs font-medium tracking-widest text-brand uppercase">
          {label}
        </p>
      )}
      <div className="max-w-[40ch] font-serif text-[1.5rem] leading-[1.3] font-medium text-foreground sm:text-[1.75rem] [&>p]:m-0 [&>p]:max-w-none [&>p]:[color:inherit] [&>p]:[font:inherit]">
        {children}
      </div>
    </aside>
  );
}

/** Two- or three-column grid of short titled items, each under a thin rule (no boxes), like the insight blocks. */
export function Cards({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return (
    <div
      className={`my-8 grid gap-x-10 gap-y-6 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
    >
      {children}
    </div>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-foreground/80 pt-4">
      <p className="text-lg leading-snug font-semibold text-foreground">{title}</p>
      <div className="mt-1.5 text-[1rem] leading-relaxed text-muted [&_li]:text-[1rem] [&_p]:text-[1rem] [&_p]:leading-relaxed [&_p]:text-muted [&>p]:m-0 [&_ul]:mt-2">
        {children}
      </div>
    </div>
  );
}

/** The one-line answer that opens a section: what we found, chose or learned. Read first, detail after. */
export function Lead({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 mb-8 text-[1.375rem] leading-[1.45] font-medium text-foreground sm:text-[1.5rem]">
      {children}
    </p>
  );
}

/** A research finding, its evidence, and the decision it led to (linked), so the thread from research to design is visible. */
export function Insight({
  n,
  title,
  to,
  href,
  children,
}: {
  n: number;
  title: string;
  to: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <section id={`insight-${n}`} className="mt-10 scroll-mt-24 border-t border-line pt-6">
      <p className="font-mono text-xs tracking-widest text-muted uppercase">Insight {n}</p>
      <h3 className="mt-2 text-[1.375rem] leading-snug font-semibold text-foreground">{title}</h3>
      <div className="[&>p:first-child]:mt-3 [&>p:last-child]:mb-0 [&>ul]:mb-0">{children}</div>
      <p className="mt-4 text-[1rem] text-muted">
        Led to{" "}
        <a href={href} className="font-medium text-foreground underline decoration-line underline-offset-4 hover:decoration-foreground">
          {to} ↓
        </a>
      </p>
    </section>
  );
}

/** A design decision laid out the way it was made: the question, the options, the choice and its cost. */
export function Decision({ n, id, title, children }: { n: number; id: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-16 border-t border-line pt-6">
      <p className="font-mono text-xs tracking-widest text-muted uppercase">Decision {n}</p>
      <h3 id={id} className="mt-2 scroll-mt-32 text-[1.625rem] leading-tight font-semibold text-foreground">
        {title}
      </h3>
      <dl className="mt-6 space-y-6">{children}</dl>
    </section>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sm:grid sm:grid-cols-[7.5rem_1fr] sm:gap-6">
      <dt className="pt-1 text-xs font-medium tracking-widest text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-[1.125rem] leading-[1.7] text-foreground/85 sm:mt-0 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_ul]:space-y-2">{children}</dd>
    </div>
  );
}

/** A structure or journey as numbered stages, each with what sits inside it. Text, not an image, so it reads at any width. */
export function Stages({ items }: { items: { t: string; s: string[] }[] }) {
  return (
    <ol className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((it, i) => (
        <li key={it.t} className="rounded-lg bg-surface p-4 sm:p-5">
          <p className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
          <p className="mt-1 text-lg font-semibold text-foreground">{it.t}</p>
          <ul className="mt-2 space-y-1 text-[0.95rem] leading-snug text-muted">
            {it.s.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/** A small, visible source line under outside facts. Each source opens in a new tab. */
export function Sources({ items }: { items: { name: string; href: string }[] }) {
  return (
    <p className="-mt-1 mb-4 max-w-[65ch] text-sm leading-relaxed text-muted">
      Sources:{" "}
      {items.map((s, i) => (
        <span key={s.href}>
          <a
            href={s.href}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-line decoration-1 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {s.name}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          {i < items.length - 1 ? ", " : ""}
        </span>
      ))}
    </p>
  );
}
