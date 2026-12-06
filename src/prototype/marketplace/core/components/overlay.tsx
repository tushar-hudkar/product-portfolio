"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "./icons";
import { cx } from "./ui";

/** Overlays render into a layer inside the prototype (not document.body), so they stay inside its frame. */
const LayerContext = createContext<HTMLElement | null>(null);

export function LayerProvider({ children }: { children: ReactNode }) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  return (
    <LayerContext.Provider value={node}>
      {children}
      <div ref={setNode} className="pm-layer" />
    </LayerContext.Provider>
  );
}

export function useLayer() {
  return useContext(LayerContext);
}

function useDialogBehaviour(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    // Popups and side panels take focus themselves (tabIndex -1), so keyboard and screen-reader users start inside
    // and hear the title, with no focus ring drawn on the close button after a mouse click (2026-12-06). Tab then goes
    // to the first control. Menus without tabIndex still focus their first control.
    const auto = el?.querySelector<HTMLElement>("[data-autofocus]");
    const first = auto ?? (el?.getAttribute("tabindex") === "-1" ? el : el?.querySelector<HTMLElement>("button:not([disabled]), input, textarea, select"));
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      // With dialogs stacked (a preview over a side panel), only the top one takes Esc and Tab
      const open = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (el?.getAttribute("aria-modal") === "true" && open.length > 1 && open[open.length - 1] !== el) return;
      if (e.key === "Escape") {
        // A pop-up open inside this dialog (e.g. the listings overlay in the fix panel) closes first, not the dialog
        // Same for an open dropdown list (it lives in the overlay layer, so it isn't inside the dialog)
        if (el?.querySelector(".pm-popover") || document.querySelector(".pm-listbox")) return;
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea, select, [tabindex='0']")];
        if (!items.length) return;
        const [a, b] = [items[0], items[items.length - 1]];
        if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      prev?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  return ref;
}

/* ── Modal ────────────────────────────────────── */
type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  footer?: ReactNode;
  children: ReactNode;
  hideClose?: boolean;
  className?: string;
  /** Id of a heading inside the body that names the dialog (when there is no `title`). */
  labelledBy?: string;
};

export function Modal({ open, onClose, title, description, size = "md", footer, children, hideClose, className, labelledBy }: ModalProps) {
  const layer = useLayer();
  const ref = useDialogBehaviour(open, onClose);
  const id = useId();
  if (!open || !layer) return null;
  // A click on the backdrop while a dropdown list is open only closes the list (like a native menu), not the popup
  return createPortal(
    <div className="pm-overlay" onMouseDown={(e) => e.target === e.currentTarget && !document.querySelector(".pm-listbox") && onClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? `${id}-t` : labelledBy}
        className={cx("pm-modal", `pm-modal--${size}`, className)}
      >
        {(title || !hideClose) && (
          <div className="pm-modal__head">
            <div>
              {title && (
                <h2 id={`${id}-t`} className="pm-title-md">
                  {title}
                </h2>
              )}
              {description && <p className="pm-caption pm-modal__desc">{description}</p>}
            </div>
            {!hideClose && (
              <button type="button" className="pm-icon-btn" aria-label="Close" onClick={onClose}>
                <X />
              </button>
            )}
          </div>
        )}
        <div className="pm-modal__body">{children}</div>
        {footer && <div className="pm-modal__foot">{footer}</div>}
      </div>
    </div>,
    layer,
  );
}

/* ── Drawer (right side sheet) ────────────────── */
type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  width?: number;
  children: ReactNode;
};

/** Every side panel is this wide (2026-12-01), so moving from one panel to the next never changes its size. */
export const PANEL_WIDTH = 500;

/**
 * Moving from one side panel straight to another (2026-12-02), e.g. a listing's quick view to "Improve this
 * listing" and Back again: the backdrop and the white panel stay where they are and only the content slides
 * across, forward from the right and back from the left. Before, the old panel and its backdrop vanished and the
 * new ones faded in from nothing, so the page behind blinked on every step. A panel that closes and another that
 * opens in the same update count as one handoff.
 */
let drawerClosedAt = -Infinity;
/** Which panel closed last: React's dev mode mounts each panel twice, and a panel's own re-mount isn't a handoff. */
let drawerClosedBy = "";
let nextDrawerBack = false;
/** Call just before swapping to the previous panel, so its content slides in from the left (going back). */
export function markDrawerBack() {
  nextDrawerBack = true;
}

export function Drawer({ open, onClose, title, description, actions, footer, width = PANEL_WIDTH, children }: DrawerProps) {
  const layer = useLayer();
  const ref = useDialogBehaviour(open, onClose);
  const overlayRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const shown = open && !!layer;
  // Runs after the old panel is gone and before the new one paints, so the class is in place before any animation starts
  useLayoutEffect(() => {
    if (!shown) return;
    const handoff = drawerClosedBy !== id && performance.now() - drawerClosedAt < 80;
    if (handoff) overlayRef.current?.classList.add("is-handoff", nextDrawerBack ? "is-back" : "is-forward");
    if (handoff || drawerClosedBy !== id) nextDrawerBack = false;
    return () => {
      drawerClosedAt = performance.now();
      drawerClosedBy = id;
    };
  }, [shown, id]);
  if (!shown) return null;
  return createPortal(
    <div ref={overlayRef} className="pm-overlay pm-overlay--drawer" onMouseDown={(e) => e.target === e.currentTarget && !document.querySelector(".pm-listbox") && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} className="pm-drawer" style={{ width }}>
        <div className="pm-drawer__head">
          <div className="pm-drawer__titles">
            <h2 id={`${id}-t`} className="pm-title-md">
              {title}
            </h2>
            {description && <p className="pm-caption">{description}</p>}
          </div>
          {actions}
          <button type="button" className="pm-icon-btn" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="pm-drawer__body">{children}</div>
        {footer && <div className="pm-drawer__foot">{footer}</div>}
      </div>
    </div>,
    layer,
  );
}

/* ── Popover (anchored to its trigger, closes on outside click / Esc) ── */
export function Popover({
  open,
  onClose,
  children,
  className,
  align = "start",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  align?: "start" | "end";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const parent = ref.current?.parentElement;
      if (parent && !parent.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} className={cx("pm-popover", align === "end" && "pm-popover--end", className)} role="dialog">
      {children}
    </div>
  );
}

/**
 * A pop-up that floats above the page (2026-12-01): rendered into the page's scrolling area (outside any card), so
 * no card clips it and it scrolls with the page on its own. It sits under its button (right-aligned with
 * `align="end"`), keeps to the visible area, and opens upward when there's more room above. Esc or a click outside
 * closes it.
 */
export function FloatingPanel({
  anchor,
  open,
  onClose,
  align = "end",
  className,
  label,
  children,
}: {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  align?: "start" | "end";
  className?: string;
  label: string;
  children: ReactNode;
}) {
  const layer = useLayer();
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ host: HTMLElement; style: CSSProperties } | null>(null);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const btn = anchor.current;
      if (!btn) return;
      // The page's scrolling area: the panel lives in its content, so it moves with the page
      const host = (btn.closest(".pm-main") as HTMLElement | null) ?? layer;
      if (!host) return;
      const a = btn.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      const gap = 6;
      const edge = 16;
      const visTop = Math.max(h.top, 0);
      const visBottom = Math.min(h.bottom, window.innerHeight);
      const below = visBottom - a.bottom - gap - edge;
      const above = a.top - visTop - gap - edge;
      const up = below < 320 && above > below;
      const sx = host.scrollLeft;
      const sy = host.scrollTop;
      const narrow = h.width < 640;
      const x: CSSProperties = narrow
        ? { left: edge + sx, right: edge - sx }
        : align === "end"
          ? { right: Math.max(edge, h.right - a.right) - sx }
          : { left: Math.max(edge, a.left - h.left) + sx };
      const y: CSSProperties = up ? { top: a.top - h.top + sy - gap, transform: "translateY(-100%)", maxHeight: above } : { top: a.bottom - h.top + sy + gap, maxHeight: below };
      setPlace({ host, style: { ...x, ...y } });
    };
    measure();
    window.addEventListener("resize", measure);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor.current?.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, layer, anchor, align, onClose]);

  if (!open || !place) return null;
  return createPortal(
    <div ref={ref} role="dialog" aria-label={label} className={cx("pm-floating", className)} style={place.style}>
      {children}
    </div>,
    place.host,
  );
}
