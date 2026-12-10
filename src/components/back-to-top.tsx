"use client";

import { useEffect, useState } from "react";

/**
 * A round "back to top" button for long detail pages. It appears only near the end of the page
 * (about one screen from the bottom) and sits bottom-right, on the same right edge as the pages' floating
 * prototype button. Ink on the page's own background: dark on light pages, light on dark ones and over the footer.
 * Scrolling is smooth unless the reader prefers reduced motion; focus then moves to the page title,
 * so keyboard and screen-reader users land at the top too.
 */
export function BackToTop({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const [show, setShow] = useState(false);
  // Over the dark site footer, a dark button would vanish, so it turns light there.
  const [overFooter, setOverFooter] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Only near the end: within about one screen of the bottom (the "next" block and footer).
        const remaining = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
        setShow(window.scrollY > window.innerHeight && remaining < window.innerHeight * 1.25);
        const footer = document.querySelector("footer");
        setOverFooter(!!footer && footer.getBoundingClientRect().top < window.innerHeight - 48);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function toTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    const title = document.querySelector("h1");
    if (title instanceof HTMLElement) {
      if (!title.hasAttribute("tabindex")) title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    }
  }

  const colours =
    tone === "light" || overFooter
      ? "bg-[#f2efe9] text-[#121110] hover:bg-white shadow-[0_12px_32px_-10px_rgba(0,0,0,0.7)]"
      : "bg-[#16181d] text-white hover:bg-black shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]";

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed z-40 grid size-12 place-items-center rounded-full transition-[opacity,transform,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:transition-none ${colours} ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
      style={{
        right: "max(20px, calc((100vw - 1132px) / 2 - 86px))",
        bottom: "max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
