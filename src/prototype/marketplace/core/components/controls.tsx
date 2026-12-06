"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown } from "./icons";
import { cx } from "./ui";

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

/* ── Select (native, styled) ──────────────────── */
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
  return (
    <label className={cx("pm-select", size === "sm" && "pm-select--sm")}>
      <span className={hideLabel ? "pm-sr-only" : "pm-field__label"}>{label}</span>
      <span className="pm-select__wrap">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </span>
    </label>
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
