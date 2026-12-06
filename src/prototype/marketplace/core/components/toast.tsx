"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./ui";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "./icons";

type ToastData = {
  message: string;
  action?: { label: string; onClick: () => void };
  /** success: an action finished · error: it failed · warning: it didn't happen, or it has a cost · none: a neutral note */
  tone?: "success" | "error" | "warning";
};

const ToastContext = createContext<(t: ToastData) => void>(() => {});

/**
 * How long a message stays (2026-12-01): long enough to read it, and longer when it offers an action such as Undo,
 * so the action can actually be reached. Reading time is about 1 second per 4 words on top of a 4 second base,
 * up to 12 seconds; a message with an action stays at least 10 seconds. (Before, every message left after 4 seconds,
 * often before Undo could be clicked.)
 */
export function toastDuration(t: ToastData) {
  const words = t.message.trim().split(/\s+/).length;
  const read = Math.min(12000, 4000 + words * 250);
  return t.action ? Math.max(10000, read) : read;
}

/**
 * Shows one message at a time at the top centre of the prototype, under the header. It pauses while the pointer is over it or focus is
 * inside it (WCAG 2.2.1: time limits can be paused), and has a close button, so a longer time never gets in the way.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastData & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Time left and when the current countdown started, so pausing and resuming keeps the remaining time. */
  const left = useRef(0);
  const started = useRef(0);
  const hovered = useRef(false);
  const focused = useRef(false);

  const run = useCallback((ms: number) => {
    clearTimeout(timer.current);
    left.current = ms;
    started.current = Date.now();
    timer.current = setTimeout(() => setToast(null), ms);
  }, []);
  const pause = useCallback(() => {
    clearTimeout(timer.current);
    left.current = Math.max(0, left.current - (Date.now() - started.current));
  }, []);
  // Resume only once neither the pointer nor focus is on it; give at least 2 seconds after leaving
  const resume = useCallback(() => {
    if (!hovered.current && !focused.current) run(Math.max(2000, left.current));
  }, [run]);

  const notify = useCallback(
    (t: ToastData) => {
      hovered.current = false;
      focused.current = false;
      setToast({ ...t, id: Date.now() });
      run(toastDuration(t));
    },
    [run],
  );

  const close = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Top centre under the header; a page that pins its own bar under the header (marked data-toast-below, like the
  // product page's title bar) pushes the message just below that bar, measured as it shows since the bar can wrap
  // Written straight onto the message (not through state), so showing it never needs a second render
  const toastRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = toastRef.current;
    if (!toast || !el) return;
    const place = () => {
      const bar = document.querySelector<HTMLElement>("[data-toast-below]");
      const root = bar?.closest<HTMLElement>(".pm");
      const b = bar && root && getComputedStyle(bar).position === "sticky" ? bar.getBoundingClientRect() : null;
      el.style.top = b && b.height ? `${Math.round(b.bottom - root!.getBoundingClientRect().top + 12)}px` : "";
    };
    place();
    // Moving to another page while the message shows (e.g. opening the product page) places it again
    const root = el.closest(".pm") ?? document.body;
    const mo = new MutationObserver(place);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [toast]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className={cx("pm-toast", toast.tone && `is-${toast.tone}`)}
            ref={toastRef}
            role="status"
            onMouseEnter={() => {
              hovered.current = true;
              pause();
            }}
            onMouseLeave={() => {
              hovered.current = false;
              resume();
            }}
            onFocus={() => {
              if (!focused.current) pause();
              focused.current = true;
            }}
            onBlur={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node)) return;
              focused.current = false;
              resume();
            }}
          >
            {toast.tone === "success" ? <CircleCheck aria-hidden="true" /> : toast.tone === "error" ? <CircleAlert aria-hidden="true" /> : toast.tone === "warning" ? <TriangleAlert aria-hidden="true" /> : <Info aria-hidden="true" />}
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="pm-toast__action"
                onClick={() => {
                  close();
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" className="pm-toast__close" aria-label="Dismiss message" onClick={close}>
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
