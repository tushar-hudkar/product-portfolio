"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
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
export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" }) {
  return (
    <span className={cx("pm-tip", `pm-tip--${side}`)}>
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
