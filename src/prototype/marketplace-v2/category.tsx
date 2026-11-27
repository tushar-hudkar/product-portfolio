"use client";

import { useState } from "react";
import { Check, Info } from "lucide-react";
import { Button, cx } from "../marketplace/components/ui";
import { Tooltip } from "../marketplace/components/controls";
import { Popover } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { pickCategories } from "./data";
import { useFlow } from "./store";
import { CategoryTag } from "./parts";

/**
 * The listing's Amazon category in three plain states instead of a bare percentage:
 * "Detected by AI" (confident), "Please confirm" (not sure: two choices), "Confirmed by you".
 * The match percentage lives in the info tooltip. "Change" is always there, because a confident
 * guess can still be wrong; changing re-checks the listing against the new category's rules.
 */
export function CategoryField({ id, locked, framed }: { id: string; locked?: boolean; framed?: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const c = it.category;
  const unsure = c.confidence < 80 && !it.categoryConfirmed;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = `${c.main} › ${c.sub}`;
  const options = pickCategories.filter((x) => x.toLowerCase().includes(q.trim().toLowerCase()));

  // Everything about the category lives behind "Know more", so the card shows just the category.
  // Only "Please confirm" stays visible, because it needs the seller's answer.
  const state = it.categoryConfirmed ? "Confirmed by you" : unsure ? "Please confirm" : "Detected by AI";
  const how = it.categoryConfirmed ? "You picked or confirmed it." : `${c.confidence}% match, based on the title, images and product details.`;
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
    notify({ message: `Category changed to ${value}. The listing is re-checked against Amazon's rules for ${sub.toLowerCase()} and waits for your review.` });
  };

  return (
    <div className={cx("pmb-catfield", framed && "is-framed")}>
      <div className="pmb-catfield__head">
        <span className="pm-title-sm">Category</span>
        {unsure ? (
          <span className="pmb-catfield__state pm-caption is-unsure">Please confirm</span>
        ) : (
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
            <span className="pmb-link pmb-how-link pmb-catfield__more" tabIndex={0} aria-label={`${state}. ${how} ${rules}`}>
              <Info aria-hidden="true" /> Know more
            </span>
          </Tooltip>
        )}
      </div>
      <div className="pmb-catfield__row">
        <CategoryTag c={c} confirmed={it.categoryConfirmed} />
        {!locked && (
          <span className="pm-anchor">
            <button className="pmb-link" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {unsure ? "Choose another" : "Change"}
            </button>
            <Popover open={open} onClose={() => setOpen(false)} className="pmb-catpick">
              <label className="pm-sr-only" htmlFor={`cat-q-${id}`}>
                Search categories
              </label>
              <input id={`cat-q-${id}`} className="pm-input" placeholder="Search Amazon categories" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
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
          </span>
        )}
      </div>
      {unsure && !locked && (
        <div className="pmb-catfield__ask">
          <p className="pm-caption">Not sure about this one. Which fits best? Amazon&apos;s image and content rules differ by category.</p>
          <div className="pmb-blank__actions">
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
      )}
    </div>
  );
}
