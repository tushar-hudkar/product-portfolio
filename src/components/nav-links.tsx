"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, site } from "@/lib/site";
import { projects } from "@/lib/projects";

const caseStudyPaths = new Set(projects.map((p) => `/work/${p.slug}`));

/**
 * Header text links. The current page shows in full ink with a small green dot (the same dot as the case study
 * eyebrow). "Case studies" is a homepage section: it counts as current while reading a case study.
 */
export function NavLinks() {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    href === "/#case-studies" ? caseStudyPaths.has(pathname) : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex items-center gap-3 text-[13px] min-[400px]:gap-4 min-[400px]:text-sm sm:gap-5">
      {nav.map((item) => {
        const current = isCurrent(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            onClick={(e) => {
              // Already on the homepage: scroll to the section here. If the address already ends in the same #hash,
              // the browser sees no change and wouldn't scroll at all.
              const hash = item.href.split("#")[1];
              if (!hash || pathname !== "/") return;
              const target = document.getElementById(hash);
              if (!target) return;
              e.preventDefault();
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
              history.replaceState(null, "", `#${hash}`);
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-brand ${current ? "text-foreground" : "text-muted"}`}
          >
            {current && <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />}
            <span className="weight-hover" data-text={item.label}>{item.label}</span>
          </Link>
        );
      })}
      <a
        href={site.resume || "#"}
        target={site.resume ? "_blank" : undefined}
        rel="noreferrer"
        className="whitespace-nowrap text-muted transition-colors hover:text-brand"
      >
        <span className="weight-hover" data-text="Resume">Resume</span><span aria-hidden="true" className="ml-1 hidden min-[400px]:inline-block">↗</span>
      </a>
    </div>
  );
}
