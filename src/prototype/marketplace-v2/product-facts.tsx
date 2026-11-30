"use client";

/**
 * The product page's facts outside the score (2026-11-30): price & stock, variations, product details, hidden
 * search terms, identifiers & package, how it's selling, and sync. Read-only in the prototype: they're there so the
 * page holds everything a seller expects on a product, not as new flows. Price, stock and variations are managed on
 * Seller Central; ListAI fills only what it can see or read, and never guesses facts only the seller has.
 */
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cx } from "../marketplace/components/ui";
import { ListAIIcon } from "./parts";
import type { Issue, Resolutions } from "./rejections";
import { SEARCH_TERM_BYTES, type DetailRow, type Variations } from "./facts";

/** SKU and barcode: how the product is identified (package size and fees are in Insights). */
export function Identifiers({ sku, ean }: { sku: string; ean: string }) {
  return (
    <div className="pmb-sfact">
      <p className="pm-title-sm">Identifiers</p>
      <dl className="pmb-kv">
        <div>
          <dt>SKU</dt>
          <dd>{sku}</dd>
        </div>
        <div>
          <dt>EAN</dt>
          <dd>{ean}</dd>
        </div>
      </dl>
    </div>
  );
}

/** The other colours and sizes under the same parent listing on Amazon. */
export function VariationsField({ v }: { v: Variations }) {
  return (
    <div className="pmb-field pmb-vars">
      <div className="pmb-field__head">
        <span className="pm-title-sm">Variations</span>
        <span className="pm-caption">Managed on Seller Central</span>
      </div>
      <div className="pmb-vars__row">
        <span className="pmb-vars__label">Colour</span>
        <ul className="pmb-vars__chips" aria-label="Colours">
          {v.colours.map((c) => (
            <li key={c.name} className={cx("pmb-varchip", c.current && "is-current")}>
              {c.current && <Check aria-hidden="true" />}
              {c.name}
              {c.current && <span className="pm-sr-only"> (this listing)</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className="pmb-vars__row">
        <span className="pmb-vars__label">Size</span>
        {v.sizes.length ? (
          <ul className="pmb-vars__chips" aria-label="Sizes">
            {v.sizes.map((s) => (
              <li key={s} className="pmb-varchip">
                {s}
              </li>
            ))}
          </ul>
        ) : (
          <span className="pmb-vars__value">{v.sizeNote}</span>
        )}
      </div>
      <p className="pm-caption">Each colour is its own listing on Amazon, grouped under one parent.</p>
    </div>
  );
}

const SHOWN = 6;

/**
 * Amazon's details table for the category. ListAI-filled rows carry its mark; rows it fills with the copy rewrite
 * are empty until then. A required detail Amazon rejected (only the seller knows it) shows in the table, flagged.
 */
export function ProductDetails({ rows, issue, resolved, flagged }: { rows: DetailRow[]; issue?: Issue; resolved?: Resolutions; flagged: boolean }) {
  const [all, setAll] = useState(false);
  // Amazon's rejected field sits right after the material, so it's never hidden behind "Show all"
  const list: (DetailRow & { issueId?: string })[] = [...rows];
  if (issue?.field) list.splice(3, 0, { label: issue.field, value: resolved?.[issue.id]?.value, required: true, issueId: issue.id });
  const shown = all ? list : list.slice(0, SHOWN);
  const empty = list.filter((r) => !r.value && r.ai).length;

  return (
    <div className="pmb-field">
      <div className="pmb-field__head">
        <span className="pm-title-sm">Product details</span>
        <span className="pm-caption">{list.length - list.filter((r) => !r.value).length} of {list.length} filled</span>
      </div>
      <dl className="pmb-specs" id="pmb-specs">
        {shown.map((r) => (
          <div key={r.label} id={r.issueId ? `issue-${r.issueId}` : undefined} className={cx(r.issueId && flagged && "is-flagged")}>
            <dt>{r.label}</dt>
            <dd>
              {r.value ? (
                <>
                  {r.value}
                  {r.ai && (
                    <span className="pmb-specs__ai" title="Added by ListAI">
                      <ListAIIcon />
                      <span className="pm-sr-only"> (added by ListAI)</span>
                    </span>
                  )}
                </>
              ) : r.issueId ? (
                // Red only while Amazon's rejection is open; before that it's a "check first" note in amber
                <span className={flagged ? "pmb-missing" : "pmb-specs__need"}>Missing · required by Amazon</span>
              ) : (
                <span className="pmb-specs__empty">Not filled yet</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {list.length > SHOWN && (
        <button type="button" className="pmb-link pmb-specs__more" aria-expanded={all} aria-controls="pmb-specs" onClick={() => setAll((x) => !x)}>
          {all ? "Show fewer" : `Show all ${list.length} details`}
          <ChevronDown aria-hidden="true" className={cx(all && "is-flip-y")} />
        </button>
      )}
      {empty > 0 && <p className="pm-caption">ListAI fills style and occasion from your photos when it rewrites the title &amp; description.</p>}
    </div>
  );
}

/** Amazon's hidden keywords: shoppers never see them, search does. Up to 249 bytes, no repeats of the title. */
export function SearchTerms({ terms }: { terms?: { text: string; bytes: number } }) {
  return (
    <div className="pmb-field">
      <div className="pmb-field__head">
        <span className="pm-title-sm pm-inline-icon">Hidden search terms</span>
        {terms && <span className="pm-caption">{terms.bytes}/{SEARCH_TERM_BYTES} bytes</span>}
      </div>
      {terms ? (
        <p className="pmb-field__value pmb-terms">
          {terms.text}
          <span className="pmb-specs__ai" title="Added by ListAI">
            <ListAIIcon />
            <span className="pm-sr-only"> (added by ListAI)</span>
          </span>
        </p>
      ) : (
        <p className="pmb-field__value pmb-terms is-empty">None on Amazon yet</p>
      )}
      <p className="pm-caption">
        {terms ? "Shoppers never see these. Other words buyers use for this product (synonyms, gifting, occasions) that the title doesn't." : "Shoppers never see these. ListAI adds them when it rewrites the title & description."}
      </p>
    </div>
  );
}

/** Where the listing's content came from and who changed it last, so nothing changes without the seller knowing. */
export function SyncLine({ origin, edited, unpublished }: { origin: string; edited: string; unpublished: boolean }) {
  return (
    <div className="pmb-rail__sync">
      <p className="pm-caption">{origin}</p>
      <p className="pm-caption">
        {edited}
        {unpublished ? " · not on Amazon yet" : ""}
      </p>
    </div>
  );
}
