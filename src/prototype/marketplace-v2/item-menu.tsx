"use client";

import { useState, type ReactNode } from "react";
import { Info, MoreHorizontal } from "lucide-react";
import { Button, cx } from "../marketplace/components/ui";
import { Tooltip } from "../marketplace/components/controls";
import { Popover } from "../marketplace/components/overlay";

export type MenuItem = {
  label: string;
  icon: ReactNode;
  /** Small note on the right, e.g. "Free". */
  meta?: string;
  onSelect?: () => void;
  /** Opens a second step in the same pop-up instead (e.g. "Edit with ListAI" suggestions). */
  panel?: (close: () => void) => ReactNode;
  /** Shown but not available (e.g. both revision rounds used), with a line saying why. */
  disabled?: boolean;
  note?: string;
};

/**
 * The two-icon pattern for any asset or copy field: an info icon (who made it, in a tooltip)
 * and one "…" menu with everything you can do to it. Keeps headers and images clean; the menu
 * shows only what's possible for this item. Shown on hover or keyboard focus by its container.
 */
export function ItemMenu({ label, info, items, className }: { label: string; info: string; items: MenuItem[]; className?: string }) {
  const [view, setView] = useState<false | "menu" | number>(false);
  const close = () => setView(false);
  const step = typeof view === "number" ? items[view] : null;
  return (
    <span className={cx("pmb-itemmenu", className)}>
      <Tooltip content={info} side="bottom">
        <span className="pmb-tool pmb-tool--info" tabIndex={0} aria-label={info}>
          <Info aria-hidden="true" />
        </span>
      </Tooltip>
      {items.length > 0 && (
        <span className="pm-anchor">
          <Tool label={`${label} actions`} icon={<MoreHorizontal />} expanded={view !== false} haspopup onClick={() => setView((v) => (v === false ? "menu" : false))} />
          <Popover open={view !== false} onClose={close} align="end" className={cx("pmb-assetedit", view === "menu" && "pmb-actmenu")}>
            {step?.panel ? (
              step.panel(close)
            ) : (
              <ul className="pmb-actmenu__list" role="menu" aria-label={`${label} actions`}>
                {items.map((m, i) => (
                  <li key={m.label} role="none">
                    <button
                      role="menuitem"
                      aria-disabled={m.disabled || undefined}
                      className={cx(m.disabled && "is-disabled", m.note && "has-note")}
                      onClick={() => {
                        if (m.disabled) return;
                        if (m.panel) return setView(i);
                        close();
                        m.onSelect?.();
                      }}
                    >
                      {m.icon} {m.label}
                      {m.meta && <span className="pmb-actmenu__meta">{m.meta}</span>}
                      {m.note && <span className="pmb-actmenu__note">{m.note}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Popover>
        </span>
      )}
    </span>
  );
}

/** "Edit with ListAI" step: suggestions, plus an optional box to describe your own change. */
export function EditPanel({ hint, chips, placeholder, onApply }: { hint: string; chips: string[]; placeholder?: string; onApply: (text: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <>
      <p className="pm-title-sm">Edit with ListAI</p>
      <p className="pm-caption">{hint}</p>
      <div className="pmb-assetedit__chips">
        {chips.map((c) => (
          <button key={c} className="pmb-chipbtn" onClick={() => onApply(c)}>
            {c}
          </button>
        ))}
      </div>
      {placeholder && (
        <form
          className="pmb-assetedit__form"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) onApply(note.trim());
          }}
        >
          <label className="pm-sr-only" htmlFor="pmb-edit-note">
            Describe a change
          </label>
          <input id="pmb-edit-note" className="pm-input" placeholder={placeholder} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          <Button size="sm" variant="ai" type="submit" disabled={!note.trim()}>
            Apply
          </Button>
        </form>
      )}
    </>
  );
}

/**
 * An icon-only action with its name in a tooltip (and as its accessible name).
 * Used where actions appear on hover or keyboard focus, so they stay small and out of the way.
 */
export function Tool({ label, icon, onClick, expanded, haspopup }: { label: string; icon: ReactNode; onClick: () => void; expanded?: boolean; haspopup?: boolean }) {
  return (
    <Tooltip content={label} side="bottom">
      <button type="button" className="pm-icon-btn pmb-tool" aria-label={label} aria-expanded={expanded} aria-haspopup={haspopup ? "menu" : undefined} onClick={onClick}>
        {icon}
      </button>
    </Tooltip>
  );
}

