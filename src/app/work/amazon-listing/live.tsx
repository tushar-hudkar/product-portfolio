"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, Laptop } from "@phosphor-icons/react";

const W = 1440;
const H = 900;
const SRC = "/prototype/marketplace";

/**
 * The working prototype inside a browser frame, scaled down from a 1440 × 900 window.
 * It loads only on screens wide enough to use it; smaller screens see a screenshot and a link.
 */
export function LivePrototype() {
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [on, setOn] = useState(false);
  const [run, setRun] = useState(0);
  const [touched, setTouched] = useState(false);

  // The prototype is on the same origin, so a click or key press inside it can be heard here.
  // It runs on every page load inside the frame, and only the first interaction matters.
  const listen = () => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const mark = () => setTouched(true);
    doc.addEventListener("pointerdown", mark, { once: true });
    doc.addEventListener("keydown", mark, { once: true });
  };

  const restart = () => {
    setTouched(false);
    setRun((n) => n + 1);
  };

  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const fit = () => {
      if (frame.current) frame.current.style.transform = `scale(${el.clientWidth / W})`;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && window.matchMedia("(min-width: 900px)").matches) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = screen.current;
    if (on && el && frame.current) frame.current.style.transform = `scale(${el.clientWidth / W})`;
  }, [on, run]);

  return (
    <figure className="live">
      <div className="browser">
        <div className="bar" aria-hidden>
          <i /><i /><i />
          <span className="url">dresma · Amazon Listing</span>
        </div>
        <div className="screen" ref={screen}>
          <Image
            src="/work/amazon-listing/catalogue.webp"
            alt="Amazon Listing after import: Insights, Listing health with 16 low, 6 medium and 2 high listings, a catalog score of 30 that can reach 76, and recommendations"
            width={2400}
            height={1500}
            sizes="(min-width: 1200px) 1100px, 100vw"
            priority
          />
          {on && (
            <iframe
              key={run}
              ref={frame}
              src={SRC}
              title="Amazon Listing, working prototype"
              width={W}
              height={H}
              loading="lazy"
              onLoad={listen}
            />
          )}
          {on && touched && (
            <div className="frame-tools">
              <button type="button" className="tool" onClick={restart} aria-label="Start the prototype again" data-tip="Start again">
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
      <figcaption>
        <span className="only-big">
          Working prototype. Try it right here, or click{" "}
          <span className="cap-icon" aria-hidden><Laptop size={14} weight="bold" /></span>
          <span className="sr-only">the floating full-screen button</span> to view it full screen.
        </span>
        <span className="only-small">The prototype is made for a computer screen. Open it there for the full flow.</span>
      </figcaption>
    </figure>
  );
}
