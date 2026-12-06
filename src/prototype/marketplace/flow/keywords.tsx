"use client";

import { useState } from "react";
import { Check, EyeOff, Info, Minus, Plus, Search, Type } from "../core/components/icons";
import { cx } from "../core/components/ui";
import { Tooltip } from "../core/components/controls";
import { Popover } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { addKeywordToTitle, coversKeyword, droppedKeywordsFor, removeKeywordFromTitle } from "./data";
import { bytesOf, SEARCH_TERM_BYTES, termsCover, termsTextOf, termsWithout } from "./facts";
import { useFlow } from "./store";

const TITLE_MAX = 200;

/**
 * The searches shoppers use for this product, and whether the listing can be found for each:
 * in the title (✓), in Amazon's hidden search terms (✓ "search terms"), or not yet (+).
 * Every chip is a real control: add a search to the title or the hidden search terms, take it out
 * again, or mark it not relevant. Searches that contradict the product are left out, with the reason.
 */
export function KeywordChips({ id, title, keywords, locked }: { id: string; title: string; keywords: string[]; locked: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const [open, setOpen] = useState<string | null>(null);
  const terms = it.kw?.terms ?? [];
  const hidden = it.kw?.hidden ?? [];
  const dropped = droppedKeywordsFor(flow.product(id));
  const shown = keywords.filter((k) => !hidden.includes(k));
  // What the hidden search terms field holds (the same text the field shows). Once the seller has typed their own
  // terms, a search counts as covered when the text has its words; before that, when it was added from a chip.
  const own = it.facts?.terms !== undefined;
  const termsText = termsTextOf(flow.product(id).name, title, flow.pendingAssets(id).text === 2, it.facts, terms);
  // Amazon matches a search across the title and the search terms together ("slip" in the terms + "dress" in the title)
  const inTerms = (k: string) => (own ? termsCover(`${title} ${termsText}`, k) : terms.includes(k));
  const where = (k: string): "title" | "terms" | "none" => (coversKeyword(title, k) ? "title" : inTerms(k) ? "terms" : "none");
  const covered = shown.filter((k) => where(k) !== "none").length;

  const setTitle = (next: string, note: string) => flow.setCopy(id, "title", next, note);
  const act = (k: string, what: "toTitle" | "toTerms" | "outTitle" | "outTerms" | "hide") => {
    setOpen(null);
    if (what === "toTitle") {
      const next = addKeywordToTitle(title, k);
      if (next.length > TITLE_MAX) {
        flow.setKeyword(id, k, "term");
        return notify({ message: `“${k}” doesn't fit in the title (${TITLE_MAX} characters), so it went into hidden search terms instead.` });
      }
      setTitle(next, `added “${k}”`);
      return notify({ tone: "success", message: `“${k}” added to the title. Free; it waits for your review.`, action: { label: "Undo", onClick: () => setTitle(title, "edited by you") } });
    }
    if (what === "outTitle") {
      const next = removeKeywordFromTitle(title, k);
      if (!next) return notify({ tone: "warning", message: `“${k}” is part of the product's name, so it can't come out without renaming the product. Edit the title by hand if you want to.` });
      setTitle(next, `removed “${k}”`);
      return notify({ tone: "warning", message: `“${k}” removed from the title. Shoppers searching for it may not find this listing.`, action: { label: "Undo", onClick: () => setTitle(title, "edited by you") } });
    }
    if (what === "toTerms") {
      const next = termsText ? `${termsText} ${k}` : k;
      // Amazon cuts the field at 249 bytes: a search that doesn't fit isn't added (said, not silently dropped)
      if (bytesOf(next) > SEARCH_TERM_BYTES)
        return notify({ tone: "warning", message: `“${k}” doesn't fit in hidden search terms (${SEARCH_TERM_BYTES} bytes). Make room by editing them, or add it to the title.` });
      if (own) {
        flow.setFacts(id, { terms: next }, `added “${k}”`, "terms");
        return notify({ tone: "success", message: `“${k}” added to hidden search terms.`, action: { label: "Undo", onClick: () => flow.setFacts(id, { terms: termsText }, "edited by you", "terms") } });
      }
      flow.setKeyword(id, k, "term");
      return notify({ tone: "success", message: `“${k}” added to hidden search terms. Shoppers don't see it, but Amazon uses it to match searches.`, action: { label: "Undo", onClick: () => flow.setKeyword(id, k, "unterm") } });
    }
    if (what === "outTerms") {
      if (own) {
        flow.setFacts(id, { terms: termsWithout(termsText, k) }, `removed “${k}”`, "terms");
        return notify({ message: `“${k}” removed from hidden search terms.`, action: { label: "Undo", onClick: () => flow.setFacts(id, { terms: termsText }, "edited by you", "terms") } });
      }
      flow.setKeyword(id, k, "unterm");
      return notify({ message: `“${k}” removed from hidden search terms.`, action: { label: "Undo", onClick: () => flow.setKeyword(id, k, "term") } });
    }
    flow.setKeyword(id, k, "hide");
    notify({ message: `“${k}” hidden for this listing.`, action: { label: "Undo", onClick: () => flow.setKeyword(id, k, "unhide") } });
  };

  const info = "Searches shoppers type on Amazon for this product (from Amazon's search data). Covered means a shopper who types it can find this listing: through the title, or through hidden search terms.";

  return (
    <div className="pmb-kwbox">
      <p className="pmb-kwbox__head pm-caption">
        <span>
          Searches shoppers use · <strong>{covered}</strong> of {shown.length} covered
        </span>
        <Tooltip content={info}>
          <span className="pmb-tool pmb-tool--info pmb-kwbox__info" tabIndex={0} aria-label={info}>
            <Info aria-hidden="true" />
          </span>
        </Tooltip>
      </p>
      <div className="pmb-kws">
        {shown.map((k) => {
          const w = where(k);
          const label = w === "title" ? "in title" : w === "terms" ? "in hidden search terms" : "not covered";
          const chip = (
            <>
              {w === "none" ? <span aria-hidden="true">+</span> : <Check aria-hidden="true" />}
              {k}
              {w === "terms" && <span className="pmb-kwchip__tag">search terms</span>}
              <span className="pm-sr-only"> ({label})</span>
            </>
          );
          if (locked) return <span key={k} className={cx("pmb-kwchip", w !== "none" && "is-ok", w === "terms" && "is-terms")}>{chip}</span>;
          return (
            <span key={k} className="pm-anchor">
              <button className={cx("pmb-kwchip", w !== "none" && "is-ok", w === "terms" && "is-terms")} aria-haspopup="menu" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
                {chip}
              </button>
              <Popover open={open === k} onClose={() => setOpen(null)} className="pmb-assetedit pmb-actmenu pmb-kwmenu">
                <ul className="pmb-actmenu__list" role="menu" aria-label={`“${k}” options`}>
                  {w === "none" && (
                    <>
                      <li role="none">
                        <button role="menuitem" onClick={() => act(k, "toTitle")}>
                          <Type aria-hidden="true" /> Add to title <span className="pmb-actmenu__meta">Free</span>
                        </button>
                      </li>
                      <li role="none">
                        <button role="menuitem" onClick={() => act(k, "toTerms")}>
                          <Search aria-hidden="true" /> Add to hidden search terms
                        </button>
                      </li>
                      <li role="none">
                        <button role="menuitem" onClick={() => act(k, "hide")}>
                          <EyeOff aria-hidden="true" /> Not relevant, hide it
                        </button>
                      </li>
                    </>
                  )}
                  {w === "title" && (
                    <li role="none">
                      <button role="menuitem" onClick={() => act(k, "outTitle")}>
                        <Minus aria-hidden="true" /> Remove from title
                      </button>
                    </li>
                  )}
                  {w === "terms" && (
                    <>
                      <li role="none">
                        <button role="menuitem" onClick={() => act(k, "toTitle")}>
                          <Plus aria-hidden="true" /> Move into the title
                        </button>
                      </li>
                      <li role="none">
                        <button role="menuitem" onClick={() => act(k, "outTerms")}>
                          <Minus aria-hidden="true" /> Remove from search terms
                        </button>
                      </li>
                    </>
                  )}
                </ul>
              </Popover>
            </span>
          );
        })}
      </div>
      {(hidden.length > 0 || dropped.length > 0) && (
        <p className="pm-caption pmb-kwbox__foot">
          {hidden.length > 0 && (
            <>
              {hidden.length} hidden{" "}
              {!locked && (
                <button className="pmb-link" onClick={() => flow.setKeyword(id, "*", "unhide")}>
                  Show
                </button>
              )}
              {dropped.length > 0 && " · "}
            </>
          )}
          {dropped.length > 0 && (
            <>
              Left out: {dropped.map((d) => `“${d.k}” (${d.why})`).join(", ")}
            </>
          )}
        </p>
      )}
    </div>
  );
}
