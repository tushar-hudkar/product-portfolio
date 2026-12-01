"use client";

/**
 * Listings filters (2026-12-01): one "Filters" button next to search, opening a panel made for this platform instead
 * of three browser dropdowns. Brand (only when there's more than one) and Category, both single choice, applied as
 * you pick, with how many listings each choice holds. Categories are grouped by department (Women, Men, Kids), the
 * way a fashion catalogue is browsed, and only the ones the catalogue actually has are shown.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import { cx } from "../marketplace/components/ui";
import { FloatingPanel } from "../marketplace/components/overlay";

export type FilterOption = { value: string; count: number };

export function ListFilters({
  brands,
  brand,
  onBrand,
  categories,
  category,
  onCategory,
  results,
}: {
  /** Empty for a single-brand seller: the Brand section doesn't show. */
  brands: FilterOption[];
  brand: string | null;
  onBrand: (b: string | null) => void;
  categories: FilterOption[];
  category: string | null;
  onCategory: (c: string | null) => void;
  results: number;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const active = Number(!!brand) + Number(!!category);

  // Opening moves focus into the panel; closing puts it back on the button
  const wasOpen = useRef(false);
  useEffect(() => {
    // The panel mounts a frame after opening (it measures where to float first), so focus moves on the next tick
    if (open) {
      const t = setTimeout(() => panelRef.current?.querySelector<HTMLElement>("button[aria-pressed='true'], button")?.focus(), 30);
      wasOpen.current = true;
      return () => clearTimeout(t);
    }
    if (wasOpen.current) btnRef.current?.focus();
    wasOpen.current = false;
  }, [open]);

  const groups = [...new Set(categories.map((c) => c.value.split(" › ")[0]))].map((g) => ({
    name: g,
    items: categories.filter((c) => c.value.startsWith(`${g} › `)),
  }));

  return (
    <span className="pm-anchor pmb-filters">
      <button
        ref={btnRef}
        type="button"
        className={cx("pmb-filters__btn", active > 0 && "is-active")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <SlidersHorizontal aria-hidden="true" />
        <span className="pmb-filters__label">Filters</span>
        {active > 0 && (
          <span className="pmb-filters__count">
            {active}
            <span className="pm-sr-only"> active</span>
          </span>
        )}
      </button>
      <FloatingPanel anchor={btnRef} open={open} onClose={close} align="end" className="pmb-filters__panel" label="Filter listings">
        <div ref={panelRef} className="pmb-filters__inner">
          <div className="pmb-filters__head">
            <p className="pm-title-sm">Filter listings</p>
            {active > 0 && (
              <button
                type="button"
                className="pmb-link"
                onClick={() => {
                  onBrand(null);
                  onCategory(null);
                }}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Only the choices scroll; the title and Done always stay in view */}
          <div className="pmb-filters__body">
          {brands.length > 1 && (
            <section className="pmb-filters__sec" aria-labelledby="flt-brand">
              <h3 id="flt-brand" className="pm-overline">
                Brand
              </h3>
              <ul className="pmb-filters__list">
                <li>
                  <Option label="All brands" selected={!brand} onClick={() => onBrand(null)} />
                </li>
                {brands.map((b) => (
                  <li key={b.value}>
                    <Option label={b.value} count={b.count} zero={!b.count} selected={brand === b.value} onClick={() => onBrand(brand === b.value ? null : b.value)} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="pmb-filters__sec" aria-labelledby="flt-cat">
            <h3 id="flt-cat" className="pm-overline">
              Category
            </h3>
            {groups.map((g) => (
              <div key={g.name} className="pmb-filters__group">
                <p className="pmb-filters__dept">{g.name}</p>
                <ul className="pmb-filters__chips">
                  {g.items.map((c) => {
                    const on = category === c.value;
                    return (
                      <li key={c.value}>
                        <button type="button" className={cx("pmb-fltchip", on && "is-on", !c.count && !on && "is-zero")} aria-pressed={on} onClick={() => onCategory(on ? null : c.value)}>
                          {on && <Check aria-hidden="true" />}
                          {c.value.split(" › ")[1]}
                          <span className="pmb-fltchip__n">{c.count}</span>
                          <span className="pm-sr-only"> listing{c.count === 1 ? "" : "s"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>

          </div>

          <div className="pmb-filters__foot">
            <span className="pm-caption" aria-live="polite">
              {results} listing{results === 1 ? "" : "s"}
            </span>
            <button type="button" className="pm-btn pm-btn--primary pm-btn--sm" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      </FloatingPanel>
    </span>
  );
}

function Option({ label, count, zero, selected, onClick }: { label: string; count?: number; zero?: boolean; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" className={cx("pmb-fltopt", selected && "is-on", zero && !selected && "is-zero")} aria-pressed={selected} onClick={onClick}>
      <span className="pmb-fltopt__check" aria-hidden="true">
        {selected && <Check />}
      </span>
      <span className="pmb-fltopt__label">{label}</span>
      {count !== undefined && <span className="pmb-fltopt__n">{count}</span>}
    </button>
  );
}
