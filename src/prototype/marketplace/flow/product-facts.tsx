"use client";

/**
 * The product page's facts outside the score (2026-11-30): price & stock, variations, product details, hidden
 * search terms, identifiers & package, how it's selling, and sync. Read-only in the prototype: they're there so the
 * page holds everything a seller expects on a product, not as new flows. Price, stock and variations are managed on
 * Seller Central; ListAI fills only what it can see or read, and never guesses facts only the seller has.
 */
import { useState } from "react";
import { Check, ChevronDown, Pencil, RefreshCw } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { useToast } from "../core/components/toast";
import { ListAIIcon } from "./parts";
import { bannedTitleWords, checkComposition, type Issue, type Resolutions } from "./rejections";
import { bytesOf, repeatsOfTitle, SEARCH_TERM_BYTES, termsCover, termsTextOf, withoutRepeats, type DetailRow, type Variations } from "./facts";
import { coversKeyword } from "./data";
import { useFlow } from "./store";
import { EditPanel, ItemMenu, type MenuItem } from "./item-menu";

/** SKU and barcode: view-only, so one small line at the top of the content (package size and fees are in Insights). */
export function Identifiers({ sku, ean }: { sku: string; ean: string }) {
  return (
    <dl className="pmb-ids" aria-label="Identifiers">
      <div>
        <dt>SKU</dt>
        <dd className="pmb-id">{sku}</dd>
      </div>
      <div>
        <dt>EAN</dt>
        <dd className="pmb-id">{ean}</dd>
      </div>
    </dl>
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

/** Rows that live somewhere else: shown, with where to change them, never edited here. */
const OWNED_ELSEWHERE: Record<string, string> = {
  Brand: "Change it with the brand button at the top of the page",
  Department: "Comes from the listing's variations on Seller Central",
  Size: "Comes from the listing's variations on Seller Central",
};

/**
 * Amazon's details table for the category (2026-12-01: editable). The seller edits the facts they own (colour,
 * material, fit, care, origin, and style and occasion, which ListAI fills from the photos); Brand, Department and
 * Size live elsewhere and say where. Required details can't be left empty. A required detail Amazon rejected (only
 * the seller knows it) shows in the table, flagged, and can be filled here too (same check as the rejection panel).
 */
export function ProductDetails({ id, rows, issue, resolved, flagged, locked }: { id: string; rows: DetailRow[]; issue?: Issue; resolved?: Resolutions; flagged: boolean; locked: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const typed = it.facts?.details ?? {};
  // Amazon's rejected field sits right after the material, so it's never hidden behind "Show all"
  const list: (DetailRow & { issueId?: string; own?: boolean })[] = rows.map((r) => (typed[r.label] !== undefined ? { ...r, value: typed[r.label], own: true } : r));
  if (issue?.field) list.splice(3, 0, { label: issue.field, value: resolved?.[issue.id]?.value, required: true, issueId: issue.id });
  const shown = all || editing ? list : list.slice(0, SHOWN);
  const empty = list.filter((r) => !r.value && r.ai).length;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const val = (r: (typeof list)[number]) => draft[r.label] ?? r.value ?? "";
  const errOf = (r: (typeof list)[number]) => {
    const v = val(r).trim();
    if (OWNED_ELSEWHERE[r.label]) return undefined;
    // Clearing a required detail blocks saving; one that was already missing is a reminder, not a blocker
    if (r.required && !v && r.value) return "Amazon needs this detail for the category.";
    const banned = bannedTitleWords.find((w) => (/^\w/.test(w) ? new RegExp(`\\b${w}\\b`, "i").test(v) : v.includes(w)));
    if (banned) return `Amazon doesn't allow “${banned}” in product details.`;
    if (r.issueId && v) return checkComposition(v) ?? undefined;
    return undefined;
  };
  const blocked = list.some((r) => errOf(r));
  const changed = list.filter((r) => !OWNED_ELSEWHERE[r.label] && (draft[r.label] ?? r.value ?? "").trim() !== (r.value ?? "").trim());

  const start = () => {
    setDraft({});
    setEditing(true);
  };
  const save = () => {
    const details: Record<string, string> = {};
    let issueValue: string | undefined;
    changed.forEach((r) => {
      if (r.issueId) issueValue = val(r).trim();
      else details[r.label] = val(r).trim();
    });
    if (Object.keys(details).length) flow.setFacts(id, { details }, "edited by you", "details");
    if (issue && issueValue) flow.resolveIssue(id, issue.id, { how: "value", value: issueValue });
    setEditing(false);
    notify({ tone: "success", message: "Product details saved. They wait for your review and go live with your next publish." });
  };

  const items: MenuItem[] = [{ label: "Edit", icon: <Pencil aria-hidden="true" />, onSelect: start }];
  const editNote = it.edits?.details;

  return (
    <div className="pmb-field pmb-hoverzone">
      <div className="pmb-field__head">
        <span className="pm-title-sm">Product details</span>
        <span className="pmb-field__right">
          {!editing && !locked && (
            <ItemMenu className="pmb-fieldtools pmb-reveal" label="Product details" info={`Product details · From your Amazon listing${editNote ? ` · edited by you` : ""}`} items={items} />
          )}
          <span className="pm-caption">
            {list.length - list.filter((r) => !r.value).length} of {list.length} filled
          </span>
        </span>
      </div>
      {editing ? (
        <form
          className="pmb-copyedit"
          onSubmit={(e) => {
            e.preventDefault();
            if (!blocked && changed.length) save();
          }}
        >
          <dl className="pmb-specs pmb-specs--edit" id="pmb-specs">
            {list.map((r, i) => {
              const elsewhere = OWNED_ELSEWHERE[r.label];
              const err = errOf(r);
              const fid = `spec-${i}`;
              return (
                <div key={r.label}>
                  <dt>
                    {elsewhere ? (
                      r.label
                    ) : (
                      <label htmlFor={fid}>
                        {r.label}
                        {r.required && <span className="pm-sr-only"> (required)</span>}
                      </label>
                    )}
                  </dt>
                  <dd>
                    {elsewhere ? (
                      <>
                        <span>{r.value}</span>
                        <span className="pm-caption pmb-specs__where">{elsewhere}</span>
                      </>
                    ) : (
                      <>
                        <input
                          id={fid}
                          className={cx("pm-input", err && "is-invalid")}
                          value={val(r)}
                          placeholder={r.issueId ? issue?.hint : r.ai ? "ListAI fills this from your photos" : undefined}
                          aria-invalid={!!err}
                          aria-describedby={err || (r.required && !val(r).trim()) ? `${fid}-err` : undefined}
                          autoFocus={i === 1}
                          onChange={(e) => setDraft((d) => ({ ...d, [r.label]: e.target.value }))}
                        />
                        {err ? (
                          <p id={`${fid}-err`} className="pmb-copyedit__err pm-caption">
                            {err}
                          </p>
                        ) : (
                          r.required &&
                          !val(r).trim() && (
                            <p id={`${fid}-err`} className="pmb-copyedit__warn pm-caption">
                              Missing · Amazon needs this for the category. Add it now or later.
                            </p>
                          )
                        )}
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="pmb-copyedit__acts">
            <Button size="sm" variant="primary" type="submit" disabled={blocked || !changed.length}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="pmb-specs" id="pmb-specs">
            {shown.map((r) => (
              <div key={r.label} id={r.issueId ? `issue-${r.issueId}` : undefined} className={cx(r.issueId && flagged && "is-flagged")}>
                <dt>{r.label}</dt>
                <dd>
                  {r.value ? (
                    <>
                      {r.value}
                      {r.ai && !r.own && (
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
          {empty > 0 && <p className="pm-caption">ListAI fills style and occasion from your photos when it rewrites the title &amp; description, or type them yourself.</p>}
        </>
      )}
    </div>
  );
}

/**
 * Amazon's hidden keywords (2026-12-01: editable): shoppers never see them, search does. Up to 249 bytes. Edit by
 * hand (bytes and banned words block saving; words already in the title get a hint, since Amazon ignores repeats),
 * Edit with ListAI, or Regenerate, like the other ListAI copy. Searches added from the keyword chips show here too.
 */
export function SearchTerms({ id, title, copyDone, keywords, locked }: { id: string; title: string; copyDone: boolean; keywords: string[]; locked: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const p = flow.product(id);
  const text = termsTextOf(p.name, title, copyDone, it.facts, it.kw?.terms ?? []);
  const bytes = bytesOf(text);
  // The seller's text stays theirs when they add or remove a search from the chips; only ListAI's own edits
  // (its chips here) make it ListAI's again
  const byListAI = ["Remove words the title has", "Add searches the title misses"].includes(it.edits?.terms ?? "");
  const own = it.facts?.terms !== undefined && !byListAI;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const dBytes = bytesOf(draft.trim());
  const banned = bannedTitleWords.find((w) => (/^\w/.test(w) ? new RegExp(`\\b${w}\\b`, "i").test(draft) : draft.includes(w)));
  const repeats = repeatsOfTitle(draft, title);
  const tooLong = dBytes > SEARCH_TERM_BYTES;
  const take = it.facts?.termsTake ?? 0;

  const set = (next: string, note: string, message: string) => {
    const prev = it.facts?.terms;
    flow.setFacts(id, { terms: next }, note, "terms");
    notify({ tone: "success", message, action: { label: "Undo", onClick: () => flow.setFacts(id, { terms: prev ?? null }, it.edits?.terms ?? "", "terms") } });
  };

  const items: MenuItem[] = [
    {
      label: "Edit",
      icon: <Pencil aria-hidden="true" />,
      onSelect: () => {
        setDraft(text);
        setEditing(true);
      },
    },
    ...(text
      ? [
          {
            label: "Edit with ListAI",
            icon: <ListAIIcon />,
            meta: "Free",
            panel: (close: () => void) => (
              <EditPanel
                hint="Same idea, tidier terms. Free."
                chips={["Remove words the title has", "Add searches the title misses"]}
                onApply={(c) => {
                  close();
                  if (c === "Remove words the title has") {
                    const next = withoutRepeats(text, title);
                    if (next === text) return notify({ message: "No words repeat the title. Nothing to change." });
                    return set(next, c, `Hidden search terms: removed words the title already has (${bytesOf(text) - bytesOf(next)} bytes freed). Free; it waits for your review.`);
                  }
                  let next = text;
                  const added: string[] = [];
                  for (const k of keywords) {
                    if (coversKeyword(title, k) || termsCover(`${title} ${next}`, k)) continue;
                    const cand = next ? `${next} ${k}` : k;
                    if (bytesOf(cand) <= SEARCH_TERM_BYTES) {
                      next = cand;
                      added.push(k);
                    }
                  }
                  if (!added.length) return notify({ message: "Every search shoppers use is already in the title or the terms, or there's no room left." });
                  set(next, c, `Added ${added.map((k) => `“${k}”`).join(", ")} to hidden search terms. Free; it waits for your review.`);
                }}
              />
            ),
          },
        ]
      : []),
    ...(copyDone
      ? [
          {
            label: "Regenerate",
            icon: <RefreshCw aria-hidden="true" />,
            meta: "Free",
            onSelect: () => {
              const prev = { terms: it.facts?.terms, take };
              flow.setFacts(id, { terms: null, termsTake: take + 1 }, "regenerated", "terms");
              notify({ tone: "success",
                message: "New hidden search terms written. Free; they wait for your review.",
                action: { label: "Undo", onClick: () => flow.setFacts(id, { terms: prev.terms ?? null, termsTake: prev.take }, it.edits?.terms ?? "", "terms") },
              });
            },
          },
        ]
      : []),
  ];

  const save = () => {
    const prev = it.facts?.terms;
    flow.setFacts(id, { terms: draft.trim() }, "edited by you", "terms");
    setEditing(false);
    notify({ tone: "success", message: "Hidden search terms saved. They wait for your review and go live with your next publish.", action: { label: "Undo", onClick: () => flow.setFacts(id, { terms: prev ?? null }, "", "terms") } });
  };

  return (
    <div className="pmb-field pmb-hoverzone">
      <div className="pmb-field__head">
        <span className="pm-title-sm pm-inline-icon">Hidden search terms</span>
        <span className="pmb-field__right">
          {!editing && !locked && (
            <ItemMenu
              className="pmb-fieldtools pmb-reveal"
              label="Hidden search terms"
              info={`Hidden search terms · ${own ? "Written by you" : byListAI ? "Edited by ListAI" : text ? "Written by ListAI" : "None yet"}`}
              items={items}
            />
          )}
          <span className="pm-caption">{editing ? `${dBytes}/${SEARCH_TERM_BYTES} bytes` : text ? `${bytes}/${SEARCH_TERM_BYTES} bytes` : null}</span>
        </span>
      </div>
      {editing ? (
        <form
          className="pmb-copyedit"
          onSubmit={(e) => {
            e.preventDefault();
            if (!banned && !tooLong && draft.trim() !== text) save();
          }}
        >
          <label className="pm-sr-only" htmlFor={`terms-${id}`}>
            Hidden search terms
          </label>
          <textarea
            id={`terms-${id}`}
            className={cx("pm-input pmb-copyedit__ta", (banned || tooLong) && "is-invalid")}
            rows={3}
            value={draft}
            autoFocus
            placeholder="Other words shoppers use: synonyms, gifting, occasions. Separate with spaces."
            aria-invalid={!!banned || tooLong}
            aria-describedby={`terms-${id}-msg`}
            onChange={(e) => setDraft(e.target.value)}
          />
          {banned || tooLong ? (
            <p id={`terms-${id}-msg`} className="pmb-copyedit__err pm-caption">
              {banned ? `Amazon doesn't allow “${banned}” in search terms. Remove it to save.` : `Amazon reads only the first ${SEARCH_TERM_BYTES} bytes (${dBytes} now). Shorten it to save.`}
            </p>
          ) : repeats.length ? (
            <p id={`terms-${id}-msg`} className="pmb-copyedit__warn pm-caption">
              Already in the title, so Amazon ignores them here: {repeats.join(", ")}. Removing them frees room for other words.
            </p>
          ) : (
            <p id={`terms-${id}-msg`} className="pm-caption">
              Spaces between words; no commas needed. Amazon ignores words that repeat the title.
            </p>
          )}
          <div className="pmb-copyedit__acts">
            <Button size="sm" variant="primary" type="submit" disabled={!!banned || tooLong || draft.trim() === text}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          {text ? (
            <p className="pmb-field__value pmb-terms">
              {text}
              {!own && (
                <span className="pmb-specs__ai" title="Added by ListAI">
                  <ListAIIcon />
                  <span className="pm-sr-only"> (added by ListAI)</span>
                </span>
              )}
            </p>
          ) : (
            <p className="pmb-field__value pmb-terms is-empty">None on Amazon yet</p>
          )}
          <p className="pm-caption">
            {text
              ? "Shoppers never see these. Other words buyers use for this product (synonyms, gifting, occasions) that the title doesn't."
              : "Shoppers never see these. ListAI adds them when it rewrites the title & description, or write your own."}
          </p>
        </>
      )}
    </div>
  );
}

/** Where the listing's content came from and who changed it last, so nothing changes without the seller knowing. */
export function SyncLine({ origin, edited, unpublished }: { origin: string; edited: string; unpublished: boolean }) {
  return (
    // A small tinted box with the sync icon, so the origin reads as one status block, not two loose lines (2026-12-05)
    <div className="pmb-rail__sync">
      <RefreshCw className="pmb-rail__syncicon" aria-hidden="true" />
      <div className="pmb-rail__synctext">
        <p className="pm-caption">{origin}</p>
        <p className="pm-caption">
          {edited}
          {unpublished ? " · not on Amazon yet" : ""}
        </p>
      </div>
    </div>
  );
}
