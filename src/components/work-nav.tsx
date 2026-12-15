import Link from "next/link";
import { getNextProject, getProject } from "@/lib/projects";

/**
 * The end of every case study and project page: one big "next" card, then a small link to its pair
 * (the Amazon Listing project ↔ its case study) where there is one, and "View all work".
 * Case studies lead to the next case study; projects lead to the next project.
 * Each page passes its own palette, so the block sits on the page's own background.
 */

type Item = { href: string; title: string; summary: string };

// Projects with their own pages, in homepage order. Maayka is locked, so it isn't in the loop yet.
const projectPages: (Item & { key: string })[] = [
  {
    key: "amazon-listing",
    href: "/work/amazon-listing",
    title: "Marketplace Listing Platform",
    summary: "Score every listing in a catalog, fix the gaps with AI, and publish once the seller approves, so a whole catalog improves in one pass instead of one listing at a time.",
  },
  {
    key: "fairmarq",
    href: "/work/fairmarq",
    title: "Fairmarq: money decisions are never just maths",
    summary: "A decision-support app for people who send money home, travel or get paid from abroad.",
  },
];

// Pages that tell the same work twice: the project page (what I built) and the case study (why).
const pairs: Record<string, { href: string; label: string }> = {
  "amazon-listing": { href: "/work/ai-marketplace-listing", label: "Read the case study" },
  "ai-marketplace-listing": { href: "/work/amazon-listing", label: "See the project" },
};

const palettes = {
  site: {
    wrap: "",
    card: "bg-surface hover:bg-[#e1e5eb]",
    tag: "text-brand",
    title: "text-foreground",
    muted: "text-muted",
    link: "text-muted decoration-line hover:text-foreground hover:decoration-foreground",
  },
  listing: {
    // Dark pages: pb-32 + -mb-32 covers the footer's top margin, so no light strip shows above the footer.
    wrap: "bg-[#121110] pb-32 -mb-32",
    card: "bg-[#1a1917] hover:bg-[#22201d]",
    tag: "text-[#b4a6ff]",
    title: "text-[#f3f1ec]",
    muted: "text-[#b8b2a8]",
    link: "text-[#b8b2a8] decoration-[#3a3631] hover:text-[#f3f1ec] hover:decoration-[#f3f1ec]",
  },
  fairmarq: {
    wrap: "bg-[#0b0d0c] pb-32 -mb-32",
    card: "bg-[#1a1e1c] hover:bg-[#212624]",
    tag: "text-[#2fbf7f]",
    title: "text-[#f2f4f3]",
    muted: "text-[#9ba19d]",
    link: "text-[#9ba19d] decoration-[#2c312e] hover:text-[#f2f4f3] hover:decoration-[#f2f4f3]",
  },
};

export function WorkNav({ current, palette = "site" }: { current: string; palette?: keyof typeof palettes }) {
  const c = palettes[palette];
  const projectIndex = projectPages.findIndex((p) => p.key === current);
  let label: string;
  let next: Item;
  if (projectIndex >= 0) {
    label = "next project";
    next = projectPages[(projectIndex + 1) % projectPages.length];
  } else {
    const n = getNextProject(current);
    label = "next case study";
    next = { href: `/work/${n.slug}`, title: n.cardTitle ?? n.title, summary: n.summary };
  }
  // "Back to the list you came from": project pages → the projects, case studies → the case study list.
  const all = projectIndex >= 0 ? { href: "/#work", label: "View all work" } : { href: "/#case-studies", label: "View all case studies" };
  const pair = pairs[current];
  // Don't offer the pair twice if it is also the "next" page.
  const showPair = pair && pair.href !== next.href && (projectIndex >= 0 || getProject(current));

  return (
    <div className={`${c.wrap} pt-32`}>
      <nav aria-label="More work" className="mx-auto max-w-6xl px-6">
        <Link href={next.href} className={`group grid gap-4 rounded-lg p-8 transition-colors sm:p-12 ${c.card}`}>
          <p className={`font-hand text-2xl ${c.tag}`}>{label}</p>
          <p className={`font-serif text-3xl leading-tight sm:text-5xl ${c.title}`}>
            {next.title}{" "}
            <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none">
              →
            </span>
          </p>
          <p className={`max-w-2xl ${c.muted}`}>{next.summary}</p>
        </Link>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-sm">
          {showPair ? (
            <Link href={pair.href} className={`underline underline-offset-[6px] transition-colors ${c.link}`}>
              {pair.label} →
            </Link>
          ) : (
            <span />
          )}
          <Link href={all.href} className={`underline underline-offset-[6px] transition-colors ${c.link}`}>
            {all.label} →
          </Link>
        </div>
      </nav>
    </div>
  );
}
