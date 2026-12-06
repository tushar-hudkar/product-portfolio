"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "./icons";
import { cx } from "./ui";
import { useLayer } from "./overlay";

/* ── Checkbox ─────────────────────────────────── */
export function Checkbox({
  checked,
  indeterminate,
  onChange,
  label,
  hideLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hideLabel?: boolean;
}) {
  return (
    <label className={cx("pm-check", hideLabel && "pm-check--bare")} onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        ref={(el) => {
          if (el) el.indeterminate = !!indeterminate && !checked;
        }}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="pm-check__box" aria-hidden="true">
        {checked ? <Check /> : indeterminate ? <span className="pm-check__dash" /> : null}
      </span>
      <span className={hideLabel ? "pm-sr-only" : "pm-check__label"}>{label}</span>
    </label>
  );
}

/* ── Radio card (a selectable row) ───────────── */
export function RadioRow({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className={cx("pm-radio-row", checked && "is-checked")}>
      <span className="pm-radio-row__content">{children}</span>
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span className="pm-radio" aria-hidden="true" />
    </label>
  );
}

/* ── Switch ───────────────────────────────────── */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx("pm-switch", checked && "is-on")}
      onClick={() => onChange(!checked)}
    >
      <span className="pm-switch__thumb" />
    </button>
  );
}

/* ── Segmented control ────────────────────────── */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className={cx("pm-seg", disabled && "is-disabled")} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          className={cx("pm-seg__item", value === o.value && "is-active")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── Select (custom listbox) ──────────────────────
   Replaced the native <select> (2026-12-07): on a Mac its open list is the system menu, see-through and blurred,
   so other fields showed through it and it looked different on every platform. This is the WAI-ARIA "select-only
   combobox": focus stays on the button (so popups keep their focus trap), arrows move through the options, Enter,
   Space or Tab picks, Esc closes without a change, typing a character jumps to it. The list floats in the overlay
   layer, so no card or popup clips it, and opens upward when there's no room below. */
export function Select({
  value,
  onChange,
  options,
  label,
  hideLabel,
  size = "md",
}: {
  value: string | number;
  onChange: (v: string) => void;
  options: (string | number)[];
  label: string;
  hideLabel?: boolean;
  size?: "sm" | "md";
}) {
  const id = useId();
  const layer = useLayer();
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  // -1 when the value isn't one of the options: nothing is marked selected, and the list starts at the top
  const cur = options.findIndex((o) => String(o) === String(value));
  const [active, setActive] = useState(Math.max(0, cur));
  const [pos, setPos] = useState<CSSProperties>({ visibility: "hidden" });

  const show = (at = Math.max(0, cur)) => {
    setActive(at);
    setOpen(true);
  };
  const close = () => setOpen(false);
  const pick = (i: number) => {
    if (String(options[i]) !== String(value)) onChange(String(options[i]));
    close();
  };

  // Place the list under the button (or above it when there's more room there), inside the visible area
  useLayoutEffect(() => {
    if (!open || !layer || !btnRef.current || !listRef.current) return;
    const b = btnRef.current.getBoundingClientRect();
    const l = layer.getBoundingClientRect();
    // Measured at full height, not squeezed by the last opening's max height, so up/down is decided on the real size
    listRef.current.style.maxHeight = "none";
    const h = listRef.current.offsetHeight;
    const bottom = Math.min(l.bottom, window.innerHeight);
    const top = Math.max(l.top, 0);
    const below = bottom - b.bottom - 8;
    const up = below < h && b.top - top - 8 > below;
    // Never taller than the room there is, so it can't run off the visible area (it scrolls inside instead). Set on
    // the element too: React skips a style that didn't change, which would leave the "none" from measuring
    const maxHeight = Math.max(0, (up ? b.top - top : bottom - b.bottom) - 12);
    listRef.current.style.maxHeight = `${maxHeight}px`;
    setPos({
      left: b.left - l.left,
      minWidth: b.width,
      top: up ? undefined : b.bottom - l.top + 4,
      bottom: up ? l.bottom - b.top + 4 : undefined,
      maxHeight,
    });
  }, [open, layer]);

  // Keep the active option in view while moving with the keyboard. Scrolls only the list itself (scrollIntoView would
  // also scroll the page behind it, which closes the list)
  useEffect(() => {
    const list = listRef.current;
    const opt = list?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!open || !list || !opt) return;
    if (opt.offsetTop < list.scrollTop) list.scrollTop = opt.offsetTop;
    else if (opt.offsetTop + opt.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = opt.offsetTop + opt.offsetHeight - list.clientHeight;
  }, [open, active, pos]);

  // A click outside, a scroll of the page behind or a resize closes it, like a native menu
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.contains(t) && !btnRef.current?.contains(t)) close();
    };
    const onScroll = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const onKey = (e: ReactKeyboardEvent) => {
    const last = options.length - 1;
    const char = e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " " ? e.key.toLowerCase() : "";
    const match = char ? options.findIndex((o, i) => i > (open ? active : cur) && String(o).toLowerCase().startsWith(char)) : -1;
    const jump = match >= 0 ? match : char ? options.findIndex((o) => String(o).toLowerCase().startsWith(char)) : -1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(last); }
      else if (jump >= 0) { e.preventDefault(); show(jump); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp" && e.altKey) { e.preventDefault(); pick(active); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home" || e.key === "PageUp") { e.preventDefault(); setActive(e.key === "Home" ? 0 : Math.max(0, active - 10)); }
    else if (e.key === "End" || e.key === "PageDown") { e.preventDefault(); setActive(e.key === "End" ? last : Math.min(last, active + 10)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") pick(active);
    else if (jump >= 0) { e.preventDefault(); setActive(jump); }
  };

  return (
    <span className={cx("pm-select", size === "sm" && "pm-select--sm")}>
      <span id={`${id}-l`} className={hideLabel ? "pm-sr-only" : "pm-field__label"}>
        {label}
      </span>
      <span className="pm-select__wrap">
        <button
          ref={btnRef}
          type="button"
          role="combobox"
          className="pm-select__btn"
          aria-labelledby={`${id}-l`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open ? `${id}-o${active}` : undefined}
          onClick={() => (open ? close() : show())}
          onKeyDown={onKey}
        >
          {value}
        </button>
        <ChevronDown aria-hidden="true" />
      </span>
      {open &&
        layer &&
        createPortal(
          <ul ref={listRef} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-l`} className={cx("pm-listbox", size === "sm" && "pm-listbox--sm")} style={pos}>
            {options.map((o, i) => {
              const sel = i === cur;
              return (
                <li
                  key={o}
                  id={`${id}-o${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={sel}
                  className={cx("pm-listbox__opt", i === active && "is-active", sel && "is-selected")}
                  onMouseMove={() => i !== active && setActive(i)}
                  // Keep focus on the button, so the click doesn't blur it first
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    pick(i);
                    btnRef.current?.focus({ preventScroll: true });
                  }}
                >
                  <span className="pm-listbox__tick" aria-hidden="true">{sel && <Check />}</span>
                  {o}
                </li>
              );
            })}
          </ul>,
          layer,
        )}
    </span>
  );
}

/* ── Tooltip (CSS-only, shows on hover and keyboard focus) ── */
export function Tooltip({ content, children, side = "top", className, style }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom"; className?: string; style?: CSSProperties }) {
  // Flip to the other side when the bubble wouldn't fit inside the scrolling area (or the window), so a tooltip near
  // the top or bottom edge is never cut off. Measured on hover/focus, before it shows. (2026-12-05)
  const [shown, setShown] = useState(side);
  const place = (e: { currentTarget: HTMLSpanElement }) => {
    const tip = e.currentTarget;
    const bubble = tip.querySelector<HTMLElement>(".pm-tip__bubble");
    if (!bubble) return;
    let box: DOMRect | { top: number; bottom: number } = { top: 0, bottom: window.innerHeight };
    for (let el = tip.parentElement; el && el !== document.body; el = el.parentElement) {
      // Only real scroll areas: a small "overflow: hidden" wrapper (text ellipsis) isn't the edge that cuts it off
      if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
        box = el.getBoundingClientRect();
        break;
      }
    }
    const r = tip.getBoundingClientRect();
    const need = bubble.offsetHeight + 12;
    const above = r.top - Math.max(box.top, 0);
    const below = Math.min(box.bottom, window.innerHeight) - r.bottom;
    setShown(side === "top" ? (above < need && below > above ? "bottom" : "top") : below < need && above > below ? "top" : "bottom");
    // Sideways: nudge the bubble back inside the nearest clipping box (a drawer, a panel, the window) with the
    // separate `translate` property, which adds to whatever transform each placement already uses.
    bubble.style.translate = "";
    let left = 8;
    let right = window.innerWidth - 8;
    for (let el = tip.parentElement; el && el !== document.body; el = el.parentElement) {
      if (el.clientWidth >= 200 && /(auto|scroll|hidden|clip)/.test(getComputedStyle(el).overflowX)) {
        const b = el.getBoundingClientRect();
        left = Math.max(left, b.left + 8);
        right = Math.min(right, b.right - 8);
      }
    }
    const br = bubble.getBoundingClientRect();
    const shift = br.left < left ? left - br.left : br.right > right ? right - br.right : 0;
    if (shift) bubble.style.translate = `${Math.round(shift)}px 0`;
  };
  return (
    <span className={cx("pm-tip", `pm-tip--${shown}`, className)} style={style} onMouseEnter={place} onFocus={place}>
      {children}
      <span role="tooltip" className="pm-tip__bubble">
        {content}
      </span>
    </span>
  );
}

/* ── Skeleton ─────────────────────────────────── */
export function Skeleton({ w = "100%", h = 12, r = 6 }: { w?: number | string; h?: number; r?: number }) {
  return <span className="pm-skel" style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;
}

/* ── Spinner ──────────────────────────────────── */
export function Spinner({ size = 16 }: { size?: number }) {
  return <span className="pm-spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}
