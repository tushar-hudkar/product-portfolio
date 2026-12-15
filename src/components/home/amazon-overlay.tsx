"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useInertOutside } from "@/components/use-inert-outside";

/*
 * The Amazon Listing prototype in a browser frame, opened over the homepage when a visitor clicks the demo
 * (the "Try the prototype" button still opens it in a new tab). Same idea as Fairmarq's overlay and the same frame
 * as the Amazon project page: the 1440 × 900 app scaled to fit. Made for computers, so below 900px the demo links to
 * the project page instead.
 */

const SRC = "/prototype/marketplace";
const W = 1440;
const H = 900;
const OPEN_EVENT = "amazon-listing:open";
const DESKTOP = "(min-width: 900px)";

/** Covers the demo: a plain link (works without JavaScript), opening the overlay on computers. */
export function AmazonTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <Link
      href="/work/amazon-listing"
      aria-haspopup="dialog"
      aria-label="Try the Amazon Listing prototype here"
      className={className}
      onClick={(e) => {
        if (!window.matchMedia(DESKTOP).matches) return; // phones and tablets: the project page
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: e.currentTarget }));
      }}
    >
      {children}
    </Link>
  );
}

export function AmazonOverlay() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [run, setRun] = useState(0);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const unmountTimer = useRef(0);
  // Tab stays inside the overlay and screen readers skip the page behind it.
  useInertOutside(dialog, open);

  const fit = useCallback(() => {
    if (screen.current && frame.current) frame.current.style.transform = `scale(${screen.current.clientWidth / W})`;
  }, []);

  useEffect(() => {
    // Focus goes back to the demo on close (a mouse click doesn't focus a link in every browser, so it's passed in).
    const onOpen = (e: Event) => {
      window.clearTimeout(unmountTimer.current); // reopened within the 200ms fade-out: keep it mounted
      lastFocus.current = ((e as CustomEvent).detail as HTMLElement | undefined) ?? (document.activeElement as HTMLElement | null);
      setTouched(false);
      setMounted(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    document.body.style.overflow = "";
    window.clearTimeout(unmountTimer.current);
    unmountTimer.current = window.setTimeout(() => setMounted(false), 200);
    // Next frame, once the page behind is no longer inert (an inert element can't take focus).
    requestAnimationFrame(() => lastFocus.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      setOpen(true);
      fit();
      closeRef.current?.focus();
    });
    // Esc on the page closes; inside the prototype Esc stays the prototype's (it closes its own dialogs).
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", fit);
      document.body.style.overflow = "";
    };
  }, [mounted, close, fit]);

  // Same origin, so the first click or key press inside the prototype can be heard here (shows Start again).
  const listen = () => {
    fit();
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const mark = () => setTouched(true);
    doc.addEventListener("pointerdown", mark, { once: true });
    doc.addEventListener("keydown", mark, { once: true });
  };

  if (!mounted) return null;

  const btn =
    "group/btn relative flex items-center justify-center rounded-full border border-white/12 bg-[#1c1b19] text-white/85 transition-colors hover:bg-[#2a2926] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white";
  const tip =
    "pointer-events-none absolute right-[calc(100%+12px)] rounded-full border border-white/12 bg-[#1c1b19] px-3 py-2 text-[13px] font-medium whitespace-nowrap text-white opacity-0 transition-opacity group-hover/btn:opacity-100 group-focus-visible/btn:opacity-100";

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label="Amazon Listing prototype"
      className={`fixed inset-0 z-60 flex items-center justify-center bg-[rgba(8,7,6,0.86)] px-24 py-10 backdrop-blur-lg transition-opacity duration-200 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {/* The browser frame: as wide as fits, never taller than the window. */}
      <div
        className="overflow-hidden rounded-xl border border-[#2f2c28] bg-[#1c1b19] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
        style={{ width: `min(${W}px, 100%, calc((100svh - 80px - 38px) * ${W / H}))` }}
      >
        <div className="flex h-[38px] items-center gap-[7px] border-b border-[#2f2c28] px-3.5" aria-hidden>
          <i className="size-2.5 rounded-full bg-[#3a3732]" />
          <i className="size-2.5 rounded-full bg-[#3a3732]" />
          <i className="size-2.5 rounded-full bg-[#3a3732]" />
          <span className="mx-auto -translate-x-6 rounded-md bg-[#262420] px-3.5 py-1.5 font-mono text-xs text-[#8d877d]">dresma · Amazon Listing</span>
        </div>
        <div ref={screen} className="relative overflow-hidden bg-[#f7f6f3]" style={{ aspectRatio: `${W} / ${H}` }}>
          <iframe
            key={run}
            ref={frame}
            src={SRC}
            title="Amazon Listing, working prototype"
            width={W}
            height={H}
            onLoad={listen}
            className="absolute top-0 left-0 origin-top-left border-0"
          />
        </div>
      </div>

      {/* Close, then Start again (once used), then the full page in a new tab: on the right, like Fairmarq's. */}
      <div className="fixed top-1/2 right-5 flex -translate-y-1/2 flex-col items-center gap-3">
        <button ref={closeRef} type="button" onClick={close} aria-label="Close the prototype" className={`${btn} size-[60px]`}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className={tip}>Close</span>
        </button>
        {touched && (
          <button
            type="button"
            aria-label="Start the prototype again"
            className={`${btn} size-12 text-white/65`}
            onClick={() => {
              setTouched(false);
              setRun((r) => r + 1);
              closeRef.current?.focus();
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={tip}>Start again</span>
          </button>
        )}
        <a href={SRC} target="_blank" rel="noreferrer" aria-label="Open the prototype full page, in a new tab" className={`${btn} size-12 text-white/65`}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
          <span className={tip}>Open full page ↗</span>
        </a>
      </div>
    </div>,
    document.body,
  );
}
