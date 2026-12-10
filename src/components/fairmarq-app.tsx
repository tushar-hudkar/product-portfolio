"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./fairmarq-app.css";

/**
 * "Try the app" for Fairmarq on the homepage and Work page: the full app, from onboarding, in a phone-framed
 * overlay on this page (no new tab), the same way the Fairmarq project page does it.
 * Triggers are plain links to the app (so they still work without JavaScript); clicking one opens the overlay.
 */

const APP = "https://fairmarq.vercel.app/?fresh";
const OPEN_EVENT = "fairmarq:open";

export function FairmarqTrigger({ className, style, children, label }: { className?: string; style?: React.CSSProperties; children: React.ReactNode; label?: string }) {
  return (
    <a
      href={APP}
      aria-haspopup="dialog"
      aria-label={label}
      className={className}
      style={style}
      onClick={(e) => {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(OPEN_EVENT));
      }}
    >
      {children}
    </a>
  );
}

export function FairmarqAppOverlay() {
  const [mounted, setMounted] = useState(false); // in the DOM
  const [open, setOpen] = useState(false); // faded in
  const [canRestart, setCanRestart] = useState(false);
  const [run, setRun] = useState(0);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Desktop: the app is 393 × 852, scaled to the phone frame. Phones show it full screen, unscaled.
  const fit = useCallback(() => {
    const f = frameRef.current;
    const scr = scrRef.current;
    if (!f || !scr) return;
    f.style.transform = window.matchMedia("(min-width: 901px)").matches ? `scale(${scr.clientWidth / 393})` : "none";
  }, []);

  useEffect(() => {
    const onOpen = () => {
      lastFocus.current = document.activeElement as HTMLElement | null;
      setCanRestart(false);
      setMounted(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    document.body.style.overflow = "";
    window.setTimeout(() => setMounted(false), 200);
    lastFocus.current?.focus();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      setOpen(true);
      fit();
      closeRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    // The app reports its screen; Restart shows once the visitor has moved past the welcome screen.
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow || e.data?.type !== "fairmarq:route") return;
      const p = String(e.data.pathname || "/");
      setCanRestart(!(p === "/" || p === "/onboarding"));
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onMessage);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("resize", fit);
      document.body.style.overflow = "";
    };
  }, [mounted, close, fit]);

  if (!mounted) return null;

  // Rendered into <body>, so the card section's own layer (isolate) can't keep it under the site header.
  return createPortal(
    <div
      className={`fqa-overlay${open ? " open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Fairmarq app, full screen"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="fqa-actions">
        <button ref={closeRef} className="fqa-close" type="button" aria-label="Close the app" onClick={close}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="fqa-label">Close</span>
          <span className="fqa-tip">Close</span>
        </button>
        {canRestart && (
          <button
            className="fqa-restart"
            type="button"
            aria-label="Restart from onboarding"
            onClick={() => {
              setCanRestart(false);
              setRun((r) => r + 1);
              closeRef.current?.focus();
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="fqa-label">Restart</span>
            <span className="fqa-tip">Restart from onboarding</span>
          </button>
        )}
      </div>
      <div className="fqa-phone">
        <div className="fqa-scr" ref={scrRef}>
          <iframe ref={frameRef} title="Fairmarq app" src={run ? `${APP}&r=${run}` : APP} onLoad={fit} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
