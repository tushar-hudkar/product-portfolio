"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { cx } from "../marketplace/components/ui";
import { Modal } from "../marketplace/components/overlay";
import type { Img } from "./data";
import { ImageTile } from "./parts";

export type ViewerItem = { img: Img; label: string };

const kindName: Record<Img["kind"], string> = { main: "Main", angle: "Angle", lifestyle: "Lifestyle", infographic: "Infographic", video: "Video" };

/** A gallery as viewer items, named by kind ("Angle 1", "Angle 2" when repeated), with an optional prefix ("After · Main"). */
export function galleryItems(imgs: Img[], prefix = ""): ViewerItem[] {
  return imgs.map((img) => {
    const same = imgs.filter((x) => x.kind === img.kind);
    const name = same.length > 1 ? `${kindName[img.kind]} ${same.indexOf(img) + 1}` : kindName[img.kind];
    return { img, label: prefix ? `${prefix} · ${name}` : name };
  });
}

/**
 * A large view of the listing's images, for reviewing them closely at any stage (editing, review, Pro touch,
 * rejected, on a phone). Read-only: no actions, so it's never locked. Previous / next, the gallery strip, and a 2×
 * zoom that follows the pointer. Keys: ← → to move, Z to zoom, Esc to close (the modal handles Esc and focus).
 */
export function ImageViewer({
  items,
  start,
  onClose,
  title,
  accent,
}: {
  items: ViewerItem[];
  start: number;
  onClose: (at: number) => void;
  /** Which set this is, shown top-left (the review page: "Before", "After · 2 new", "A+ content"). */
  title?: string;
  /** Title in ListAI purple, matching the "After" column heading. */
  accent?: boolean;
}) {
  const [at, setAt] = useState(Math.min(Math.max(start, 0), items.length - 1));
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const stripRef = useRef<HTMLDivElement>(null);
  const item = items[at];
  const many = items.length > 1;

  const go = (d: number) => {
    setZoom(false);
    setAt((i) => (i + d + items.length) % items.length);
  };

  // Keep the current thumbnail in view in the strip
  useEffect(() => {
    stripRef.current?.querySelector<HTMLElement>("[aria-current=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [at]);

  // Keys work wherever focus is in the viewer (it's modal, so the page behind can't take them)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight" && many) { e.preventDefault(); setZoom(false); setAt((i) => (i + 1) % items.length); }
      else if (e.key === "ArrowLeft" && many) { e.preventDefault(); setZoom(false); setAt((i) => (i - 1 + items.length) % items.length); }
      else if ((e.key === "z" || e.key === "Z") && !e.metaKey && !e.ctrlKey) { setOrigin("50% 50%"); setZoom((z) => !z); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [many, items.length]);

  const follow = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  if (!item) return null;
  const close = () => onClose(at);

  return (
    // No title row above the image (the image is the point); the slot name is announced, and "3 of 6" sits by Zoom
    <Modal open onClose={close} size="xl" hideClose className="pmb-lb" labelledBy="pmb-lb-name">
      <span id="pmb-lb-name" className="pm-sr-only" aria-live="polite">
        {title ? `${title}: ` : ""}{item.label}{many ? `, ${at + 1} of ${items.length}` : ""}
      </span>
      {title && <p className={cx("pm-overline pmb-lb__title", accent && "pmb-ai-text")}>{title}</p>}
      <button type="button" className="pm-icon-btn pmb-lb__close" aria-label="Close" onClick={close}>
        <X aria-hidden="true" />
      </button>
      <div className="pmb-lb__wrap">
        <div className="pmb-lb__stage">
          {/* Click the image to zoom in where you point; click again to zoom out */}
          <button
            type="button"
            className={cx("pmb-lb__frame", zoom && "is-zoomed")}
            aria-label={zoom ? `Zoom out of ${item.label}` : `Zoom in on ${item.label}`}
            aria-pressed={zoom}
            onClick={(e) => { follow(e); setZoom((z) => !z); }}
            onMouseMove={zoom ? follow : undefined}
          >
            <span className="pmb-lb__zoomer" style={{ transformOrigin: origin }}>
              <ImageTile key={item.img.key} img={item.img} className="pmb-lb__img" />
            </span>
          </button>
          {many && (
            <>
              <button type="button" className="pm-icon-btn pmb-lb__nav is-prev" aria-label="Previous image" onClick={() => go(-1)}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" className="pm-icon-btn pmb-lb__nav is-next" aria-label="Next image" onClick={() => go(1)}>
                <ChevronRight aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="pmb-lb__bar">
          {many ? (
            <div ref={stripRef} className="pmb-lb__strip" role="group" aria-label="Images">
              {items.map((x, i) => (
                <button
                  key={x.img.key}
                  type="button"
                  className={cx("pmb-lb__thumb", i === at && "is-current")}
                  aria-current={i === at}
                  aria-label={x.label}
                  onClick={() => { setZoom(false); setAt(i); }}
                >
                  <ImageTile img={x.img} />
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          {many && (
            <span className="pm-caption pmb-lb__count" aria-hidden="true">
              {at + 1} of {items.length}
            </span>
          )}
          <button type="button" className="pmb-link pmb-lb__zoombtn" aria-pressed={zoom} onClick={() => { setOrigin("50% 50%"); setZoom((z) => !z); }}>
            {zoom ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
            {zoom ? "Zoom out" : "Zoom in"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
