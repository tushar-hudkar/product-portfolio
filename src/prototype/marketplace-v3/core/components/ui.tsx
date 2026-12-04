/**
 * Marketplace prototype — core UI components.
 * Styles live in styles/components.css (one block per component).
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* ── Button ───────────────────────────────────── */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "ai";
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
  iconAfter?: ReactNode;
};

export function Button({ variant = "secondary", size = "md", icon, iconAfter, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx("pm-btn", `pm-btn--${variant}`, size !== "md" && `pm-btn--${size}`, className)}
      {...rest}
    >
      {icon}
      {children}
      {iconAfter}
    </button>
  );
}

/* ── Icon button ──────────────────────────────── */
type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; dot?: boolean };

export function IconButton({ label, dot, className, children, ...rest }: IconButtonProps) {
  return (
    <button type="button" aria-label={label} title={label} className={cx("pm-icon-btn", className)} {...rest}>
      {children}
      {dot && <span className="pm-icon-btn__dot" aria-hidden="true" />}
    </button>
  );
}

/* ── Badge ────────────────────────────────────── */
export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "ai";

export function Badge({ tone = "neutral", dot, icon, children }: { tone?: Tone; dot?: boolean; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={cx("pm-badge", tone !== "neutral" && `pm-badge--${tone}`)}>
      {dot && <span className="pm-badge__dot" aria-hidden="true" />}
      {icon}
      {children}
    </span>
  );
}

/* ── Card ─────────────────────────────────────── */
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cx("pm-card", className)} {...rest}>
      {children}
    </section>
  );
}

/* ── Score ring ───────────────────────────────── */
/** Bands follow the original score mechanism: 1–30 low, 31–70 mid, 71–99 high. */
export function scoreBand(value: number): "low" | "mid" | "high" {
  if (value <= 30) return "low";
  if (value <= 70) return "mid";
  return "high";
}

export function ScoreRing({ value, size = 96, stroke = 8, caption }: { value: number; size?: number; stroke?: number; caption?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const band = scoreBand(value);
  return (
    <div className={cx("pm-score", `pm-score--${band}`)} style={{ width: size, height: size }} role="img" aria-label={`Listing score ${value} out of 100`}>
      <svg width={size} height={size} aria-hidden="true">
        <circle className="pm-score__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="pm-score__value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <div className="pm-score__label" aria-hidden="true">
        <span className="pm-score__num" style={{ fontSize: size * 0.3 }}>
          {value}
        </span>
        {caption && <span className="pm-caption">{caption}</span>}
      </div>
    </div>
  );
}

/* ── Progress ─────────────────────────────────── */
export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="pm-progress" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="pm-progress__bar" style={{ width: `${value}%` }} />
    </div>
  );
}

/* ── Avatar ───────────────────────────────────── */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span className="pm-avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {initials}
    </span>
  );
}

export { cx };
