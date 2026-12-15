"use client";

import { useEffect, useState } from "react";
import { Laptop } from "@phosphor-icons/react";
import "./prototype-fab.css";

/**
 * Floating violet laptop button into the Amazon Listing prototype (violet = the ListAI / prototype colour), used on
 * the listing case study (light page) and the Amazon Listing project page (dark page, tone="dark"), so the way into
 * the working product is always one click away while reading. From 1280px: fixed on the right edge, mid-height, beside the text. Narrower screens: bottom-right, and it steps aside
 * near the end of the page, where the back-to-top button takes that corner.
 */
export function PrototypeFab({
  href,
  label = "Try the prototype",
  ariaLabel,
  tone = "light",
}: {
  href: string;
  label?: string;
  ariaLabel?: string;
  tone?: "light" | "dark";
}) {
  const [nearEnd, setNearEnd] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Same rule as BackToTop: within about one screen of the bottom.
        const remaining = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
        setNearEnd(window.scrollY > window.innerHeight && remaining < window.innerHeight * 1.25);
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

  return (
    <a
      className={`proto-fab${tone === "dark" ? " on-dark" : ""}${nearEnd ? " near-end" : ""}`}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={ariaLabel ?? `${label}, opens in a new tab`}
    >
      <Laptop size={30} weight="bold" aria-hidden />
      <span className="proto-fab-label" aria-hidden>
        {label} ↗
      </span>
    </a>
  );
}
