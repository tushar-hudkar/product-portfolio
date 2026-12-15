"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * The header's name beside the th mark. On the homepage the hero shows the name large, so the header's name waits
 * until it has scrolled under the header, then slides in; every other page shows it from the first paint.
 * Phones (under 640px) show the mark only, so "Case studies · About · Resume" fit on one line.
 */
export function HeaderName() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [heroGone, setHeroGone] = useState(false);

  useEffect(() => {
    if (!onHome) return;
    const el = document.getElementById("hero-name");
    if (!el) return;
    // The observer reports at once on observe, so the state is right from the first frame after navigation.
    const io = new IntersectionObserver(([e]) => setHeroGone(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [onHome]);

  const show = !onHome || heroGone;
  return (
    <span
      aria-hidden
      className={`font-serif text-lg leading-none font-bold whitespace-nowrap text-(--wordmark) lowercase transition-[opacity,translate,color] duration-500 ease-out max-sm:hidden min-[400px]:text-xl motion-reduce:transition-none ${
        show ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-2 opacity-0"
      }`}
    >
      tushar hudkar
    </span>
  );
}

/** The header's home link. Already on the homepage, it scrolls back to the top (a link to the same page does nothing). */
export function HomeLink({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href="/"
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        if (location.hash) history.replaceState(null, "", "/");
      }}
    >
      {children}
    </Link>
  );
}
