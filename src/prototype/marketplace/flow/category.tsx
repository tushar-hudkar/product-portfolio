"use client";

import { useState } from "react";
import { Check, ChevronDown, Info, TriangleAlert } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Tooltip } from "../core/components/controls";
import { Popover } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { pickCategories } from "./data";
import { useFlow } from "./store";
import { CategoryIcon, CategoryTag } from "./parts";

/**
 * The listing's Amazon category in three plain states instead of a bare percentage:
 * "Detected by ListAI" (confident), "Please confirm" (not sure: two choices), "Confirmed by you".
 * Not sure: one yellow "check" card, the same pattern as the brand check, instead of a label, a pill and a box.
 * The match percentage lives in the info tooltip. "Change" is always there, because a confident
 * guess can still be wrong; changing re-checks the listing against the new category's rules.
 */
export function CategoryField({
  id,
  locked,
  framed,
  row,
  chip,
}: {
  id: string;
  locked?: boolean;
  framed?: boolean;
  /** One compact row (label · value · Change), for the quick view's facts block. */
  row?: boolean;
  /** A chip (icon · category · ▾) that opens the picker, for the quick view's chip line under the title. */
  chip?: boolean;
}) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const c = it.category;
  const unsure = c.confidence < 80 && !it.categoryConfirmed;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = `${c.main} › ${c.sub}`;
  const options = pickCategories.filter((x) =>
    x.toLowerCase().includes(q.trim().toLowerCase()),
  );

  // Everything about the category lives behind "Know more", so the card shows just the category.
  // Only "Please confirm" stays visible, because it needs the seller's answer.
  const state = it.categoryConfirmed
    ? "Confirmed by you"
    : unsure
      ? "Please confirm"
      : "Detected by ListAI";
  const how = it.categoryConfirmed
    ? "You picked or confirmed it."
    : `${c.confidence}% match, based on the title, images and product details.`;
  const rules = `Checked against Amazon's rules for ${c.sub.toLowerCase()}. Image and content rules differ by category.`;

  const pick = (value: string) => {
    setOpen(false);
    setQ("");
    if (value === current) {
      if (!it.categoryConfirmed) flow.confirmCategory(id);
      return;
    }
    const [main, sub] = value.split(" › ");
    flow.changeCategory(id, main, sub);
    notify({ tone: "success",
      message: `Category changed to ${value}. The listing is re-checked against Amazon's rules for ${sub.toLowerCase()} and waits for your review.`,
    });
  };

  const knowMore = (iconOnly: boolean) => (
    <Tooltip
      // Opens downward: above, it would slide under the drawer's or product page's fixed header when scrolled
      side="bottom"
      content={
        <span className="pmb-catfield__tip">
          <strong>{state}</strong>
          <span>{how}</span>
          <span>{rules}</span>
        </span>
      }
    >
      <span
        className={cx("pmb-link pmb-how-link pmb-catfield__more", iconOnly && "is-icon")}
        tabIndex={0}
        aria-label={`${state}. ${how} ${rules}`}
      >
        <Info aria-hidden="true" />
        {!iconOnly && " Know more"}
      </span>
    </Tooltip>
  );

  const picker = (withInfo: boolean) => (
      <Popover open={open} onClose={() => setOpen(false)} className="pmb-catpick">
        {/* On the chip there's no "Know more", so what it said opens with the picker */}
        {withInfo && (
          <p className="pm-caption pmb-catpick__info">
            <strong>{state}</strong> · {how} {rules}
          </p>
        )}
        <label className="pm-sr-only" htmlFor={`cat-q-${id}`}>
          Search categories
        </label>
        <input
          id={`cat-q-${id}`}
          className="pm-input"
          placeholder="Search Amazon categories"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        <ul
          role="listbox"
          aria-label="Amazon categories"
          className="pmb-catpick__list"
          ref={(el) => {
            // Open with the current category in view.
            el?.querySelector<HTMLElement>(".is-current")?.scrollIntoView({ block: "nearest" });
          }}
        >
          {options.map((o) => (
            <li key={o} role="option" aria-selected={o === current}>
              <button className={cx(o === current && "is-current")} onClick={() => pick(o)}>
                <span>{o}</span>
                {o === current && <Check aria-hidden="true" />}
              </button>
            </li>
          ))}
          {options.length === 0 && <li className="pm-caption pmb-catpick__none">No category matches “{q}”.</li>}
        </ul>
      </Popover>
  );
  const change = !locked && (
    <span className="pm-anchor">
      <button className="pmb-link" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Change
      </button>
      {picker(false)}
    </span>
  );

  const ask = unsure && !locked && (
    <div className="pmb-brandhint" role="note">
      <TriangleAlert aria-hidden="true" />
      <div>
        <p className="pm-title-sm">Check the category</p>
        <p className="pm-caption">
          {c.alt ? `ListAI isn't sure if this is ${c.sub.toLowerCase()} or ${c.alt.toLowerCase()}.` : "ListAI isn't sure about this one."}{" "}
          Amazon&apos;s image and content rules differ by category, so pick the one that fits.
        </p>
        <div className="pmb-brandhint__acts">
          <Button size="sm" onClick={() => flow.confirmCategory(id)}>
            {c.sub}
          </Button>
          {c.alt && (
            <Button size="sm" onClick={() => flow.confirmCategory(id, c.alt)}>
              {c.alt}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
  // The check card says it, so no "Check" pill next to the category. When locked (no card), the pill stays.
  const tag = <CategoryTag c={c} confirmed={it.categoryConfirmed || (unsure && !locked)} />;

  if (chip) {
    return (
      <>
        <span className="pm-anchor pmb-chipwrap">
          {locked ? (
            <span className="pmb-brandchip is-static">
              <CategoryIcon />
              <span className="pmb-ellipsis">{current}</span>
              {unsure && <span className="pmb-cat-tag__q">Check</span>}
            </span>
          ) : (
            <button
              className={cx("pmb-brandchip", unsure && "is-unsure")}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-label={`Category: ${current}${unsure ? ", ListAI suggests checking it" : ""}. Change`}
              onClick={() => setOpen((o) => !o)}
            >
              <CategoryIcon />
              <span className="pmb-ellipsis">{current}</span>
              <ChevronDown aria-hidden="true" className="pmb-chip__caret" />
            </button>
          )}
          {!locked && picker(true)}
        </span>
        {ask && <div className="pmb-chips__card">{ask}</div>}
      </>
    );
  }

  if (row) {
    return (
      <div className="pmb-catfield is-row">
        <div className="pmb-fact">
          <span className="pmb-fact__label">Category</span>
          <span className="pmb-fact__value">
            {tag}
            {!unsure && knowMore(true)}
          </span>
          {change}
        </div>
        {ask}
      </div>
    );
  }

  return (
    <div className={cx("pmb-catfield", framed && "is-framed")}>
      <div className="pmb-catfield__head">
        <span className="pm-title-sm">Category</span>
        {!unsure && knowMore(false)}
      </div>
      {/* Framed: the label sits outside, the box holds the category and any check */}
      <div className={cx("pmb-catfield__body", framed && "pmb-catfield__box")}>
        <div className="pmb-catfield__row">
          {tag}
          {change}
        </div>
        {ask}
      </div>
    </div>
  );
}
