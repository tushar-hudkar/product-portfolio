"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, site } from "@/lib/site";

/**
 * Header text links. The current page shows in full ink with a small green dot (the same dot as the case study
 * eyebrow); Work also counts as current on every case study and project page.
 */
export function NavLinks() {
  const pathname = usePathname();
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex items-center gap-3 text-[13px] min-[400px]:gap-4 min-[400px]:text-sm sm:gap-5">
      {nav.map((item) => {
        const current = isCurrent(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 transition-colors hover:text-foreground ${current ? "text-foreground" : "text-muted"}`}
          >
            {current && <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />}
            {item.label}
          </Link>
        );
      })}
      <a
        href={site.resume || "#"}
        target={site.resume ? "_blank" : undefined}
        rel="noreferrer"
        className="whitespace-nowrap text-muted transition-colors hover:text-foreground"
      >
        Resume<span aria-hidden="true" className="hidden min-[400px]:inline"> ↗</span>
      </a>
    </div>
  );
}
