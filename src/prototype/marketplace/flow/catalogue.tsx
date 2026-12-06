"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Camera, ChevronDown, ChevronRight, CircleCheck, Clock, Gem, Info, Lock, RefreshCw, Search, TrendingDown, TrendingUp, Upload, X } from "../core/components/icons";
import { Button, cx, scoreBand } from "../core/components/ui";
import { Checkbox, Segmented, Tooltip } from "../core/components/controls";
import { Drawer, Modal, markDrawerBack } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { actionFor, allCategories, applyFix, CAP, creditsFor, fixOrder, fixes, gainOf, kitOf, listingBrands, proTouchWhat, revisionWaits, scoreOf, titlesFor, type Assets, type FixId } from "./data";
import { useFlow } from "./store";
import { CategoryTag, ListAIIcon, ListingScore, FixIcon, HowScoring, IssueChips, ListAI, proTouchTip, ReachLines, ScoreBreakdown, ScoreCell, StatusBadge, Thumb } from "./parts";
import { FixDrawer, type FixRequest } from "./fix-drawer";
import { ExtrasOrder } from "./extras";
import { CustomPackage } from "./custom-package";
import { AddPhotos } from "./photos";
import { DesktopNote, useIsMobile } from "./mobile";
import { InsightsStrip } from "./insights-panel";
import { ListFilters, SortMenu, type SortKey } from "./list-filters";

type View = "all" | "work" | "progress" | "drafts";
type Band = "low" | "mid" | "high";
const bandName: Record<Band, string> = { low: "Low", mid: "Medium", high: "High" };

/** What each list view holds, shown under the tabs so the rules aren't a guess. */
const viewHint: Record<Exclude<View, "all">, string> = {
  work: "Listings on Amazon scoring 70 or below that no one is working on yet, plus any Amazon rejected.",
  progress: "Being improved by ListAI, waiting for your review, with Pro touch, approved or publishing.",
  drafts: "Not on Amazon yet: drafts from Seller Central and listings made from your photos. They join the catalogue score once published.",
};

/** Set by the import when it finishes, so the first catalogue view after it plays the score reveal once. */
let revealNext = false;
/** The listings sort, kept for the visit. */
let sortChoice: SortKey = "attention";
export const playScoreReveal = () => {
  revealNext = true;
};

/** Counts a number up from 0 while `active`; jumps straight to the value under "reduce motion". */
function useCountUp(value: number, active: boolean, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = reduce ? 1 : Math.min(1, (t - t0) / ms);
      setN(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, active, ms]);
  return active ? n : value;
}

export function Catalogue() {
  const flow = useFlow();
  const { items } = flow.state;
  const { products } = flow;
  const [view, setView] = useState<View>("all");
  // Score reveal right after an import: bars grow, key numbers count up, then it's a normal page
  const [reveal, setReveal] = useState(() => revealNext);
  useEffect(() => {
    revealNext = false;
    if (!reveal) return;
    const t = setTimeout(() => setReveal(false), 1600);
    return () => clearTimeout(t);
  }, [reveal]);
  const [band, setBand] = useState<Band | null>(null);
  const [issue, setIssue] = useState<"any" | FixId>("any");
  /** A recommendation row's exact listings, with its own chip label, so "See listings" always shows the row's count.
   *  The generic issue filter also counted Pro-only and locked listings ("Build A+ content" 21 vs the row's 20). */
  const [pick, setPick] = useState<{ ids: string[]; label: string } | null>(null);
  const [cat, setCat] = useState("All categories");
  const [brandSel, setBrandSel] = useState("All brands");
  const [q, setQ] = useState("");
  // Search rests as a quiet "Search" button like Filters and Sort, and opens into the field on click. It stays open
  // while it holds a query; phone keeps the field always open (it's the main way to find a listing there).
  const phone = useIsMobile();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchShown = phone || searchOpen || q !== "";
  // The chosen sort stays for the visit (like the Insights reveal), so coming back from a listing keeps it
  const [sort, setSortState] = useState<SortKey>(() => sortChoice);
  const setSort = (s: SortKey) => {
    sortChoice = s;
    setSortState(s);
  };
  const [selected, setSelected] = useState<string[]>([]);
  const [peek, setPeek] = useState<string | null>(null);
  const [fix, setFix] = useState<FixRequest | null>(null);
  /** The listing whose quick view opened the fix panel, so Back returns to it. */
  const [fixFrom, setFixFrom] = useState<string | null>(null);
  const [pkg, setPkg] = useState<{ id: string; focus?: FixId | "pro" } | null>(null);
  const [extrasFor, setExtrasFor] = useState<string | null>(null);
  const [bulkPro, setBulkPro] = useState<{ f?: FixId; ids: string[] } | null>(null);
  const [photos, setPhotos] = useState<string[] | null>(null);
  const tableRef = useRef<HTMLElement>(null);

  const ready = Object.keys(items).length > 0;
  /** Someone (AI, designers or Amazon) is working on these. A rejected listing waits on the seller, so it's in Needs work instead. */
  const inProgress = ["generating", "review", "designer", "approved", "publishing"];

  // Brands only show when there's more than one: a single-brand seller never sees the label or the filter.
  const brandNames = listingBrands.map((k) => k.name).filter((n) => products.some((p) => items[p.id] && kitOf(flow.brandOf(p.id)).name === n));
  const multiBrand = brandNames.length > 1;
  // A filter for a brand that has since emptied (every listing moved away) quietly falls back to all.
  const brandOn = multiBrand && brandNames.includes(brandSel) ? brandSel : "All brands";

  const rows = products.filter((p) => {
    const it = items[p.id];
    if (!it) return false;
    const s = flow.liveScore(p.id);
    if (view === "work" && it.status !== "error" && (s > 70 || inProgress.includes(it.status) || it.draft)) return false;
    if (view === "progress" && !inProgress.includes(it.status)) return false;
    if (view === "drafts" && !it.draft) return false;
    if (band && (scoreBand(s) !== band || it.draft)) return false;
    if (pick && !pick.ids.includes(p.id)) return false;
    if (issue !== "any" && !(issue === "angle" ? flow.needsPhotos(p.id) : [...flow.openIssues(p.id), ...flow.proIssues(p.id)].includes(issue))) return false;
    if (cat !== "All categories" && `${it.category.main} › ${it.category.sub}` !== cat) return false;
    if (brandOn !== "All brands" && kitOf(flow.brandOf(p.id)).name !== brandOn) return false;
    if (q && !`${p.name} ${p.asin} ${it.sku ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  // Sorted by a snapshot taken when the page opens or the sort changes, not live: fixing a listing changes its score,
  // and the row shouldn't jump away mid-task. New listings (imports, syncs) join at the end until the next re-sort.
  const order = useMemo(() => {
    const all = products.filter((p) => items[p.id]);
    const name = (id: string) => flow.product(id).name;
    const score = (id: string) => flow.liveScore(id);
    const rank = (id: string) => (items[id].status === "error" ? 0 : items[id].draft ? 2 : 1);
    const byName = (a: string, b: string) => name(a).localeCompare(name(b));
    const ids = all.map((p) => p.id);
    const cmp: Record<SortKey, (a: string, b: string) => number> = {
      attention: (a, b) => rank(a) - rank(b) || score(a) - score(b) || byName(a, b),
      low: (a, b) => Number(!!items[a].draft) - Number(!!items[b].draft) || score(a) - score(b) || byName(a, b),
      high: (a, b) => Number(!!items[a].draft) - Number(!!items[b].draft) || score(b) - score(a) || byName(a, b),
      name: byName,
      amazon: () => 0,
    };
    return new Map([...ids].sort(cmp[sort]).map((id, i) => [id, i]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, ready]);
  rows.sort((a, b) => (order.get(a.id) ?? 1e6) - (order.get(b.id) ?? 1e6));
  const drafts = products.filter((p) => items[p.id]?.draft).length;
  /** Filters panel: categories the catalogue has and brands, each counted within the other's current choice,
   *  so a count never promises listings the pair won't show. */
  const catOf = (id: string) => `${items[id].category.main} › ${items[id].category.sub}`;
  const imported = products.filter((p) => items[p.id]);
  const inBrand = (id: string) => brandSel === "All brands" || kitOf(flow.brandOf(id)).name === brandSel;
  const catOptions = allCategories
    .filter((c) => imported.some((p) => catOf(p.id) === c))
    .map((c) => ({ value: c, count: imported.filter((p) => catOf(p.id) === c && inBrand(p.id)).length }));
  /** The chosen band has emptied out (e.g. every Medium listing was published as High), so say so instead of "No listings match". */
  const bandGone =
    band !== null && !products.some((p) => items[p.id] && !items[p.id].draft && !items[p.id].archived && scoreBand(flow.liveScore(p.id)) === band);

  const showListings = (opts: { issue?: FixId; band?: Band; pick?: { ids: string[]; label: string } }) => {
    setView("all");
    setIssue(opts.issue ?? "any");
    setPick(opts.pick ?? null);
    setBand(opts.band ?? null);
    setCat("All categories");
    setBrandSel("All brands");
    setQ("");
    requestAnimationFrame(() => scrollToTable());
  };

  /**
   * Bring the listings into view by scrolling only the page area (.pm-main). scrollIntoView would also
   * scroll the app frame around it when the list is short, pushing the whole page up and leaving a blank band.
   */
  const scrollToTable = () => {
    const table = tableRef.current;
    const main = table?.closest<HTMLElement>(".pm-main");
    if (!table || !main) return;
    const top = table.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - 24;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    main.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    table.querySelector<HTMLElement>("#list-t")?.focus({ preventScroll: true });
  };

  const allSel = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const someSel = rows.some((r) => selected.includes(r.id));
  const selectable = selected.filter((id) => flow.fixable(id));
  const proPicked = selected.filter((id) => canOrderPro(flow, id) && flow.proIssues(id).length > 0);
  const filtered = view !== "all" || band || issue !== "any" || pick || cat !== "All categories" || brandOn !== "All brands" || q;

  if (!ready) return null;

  return (
    <div className={cx("pmb-cat", reveal && "is-revealing")}>
      {/* Insights sits above Listing health: health is about the score and goes once listings reach the benchmark */}
      <InsightsStrip />
      <Health reveal={reveal} active={band} onBand={(b) => (band === b ? setBand(null) : showListings({ band: b }))} drafts={drafts} />
      <Recommendations onFix={setFix} onPro={setBulkPro} onPhotos={setPhotos} onShow={(f, pick) => showListings(pick ? { pick } : { issue: f })} />

      {/* Listings */}
      <section ref={tableRef} className="pm-card pmb-table" aria-labelledby="list-t">
        <div className="pmb-table__bar">
          <h2 id="list-t" className="pm-title-md" tabIndex={-1}>
            Listings
          </h2>
          <Segmented<View>
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: "All" },
              { value: "work", label: "Needs work" },
              { value: "progress", label: "In progress" },
              { value: "drafts", label: `Drafts${drafts ? ` · ${drafts}` : ""}` },
            ]}
          />
          <span className="pmb-grow" />
          {searchShown ? (
            <label className="pmb-search">
              <Search aria-hidden="true" />
              <span className="pm-sr-only">Search listings</span>
              <input
                ref={searchInputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, ASIN or SKU"
                autoFocus={searchOpen && !phone}
                onBlur={() => setSearchOpen(false)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && !phone) {
                    setQ("");
                    setSearchOpen(false);
                    requestAnimationFrame(() => searchBtnRef.current?.focus());
                  }
                }}
              />
              {q && (
                <button type="button" className="pmb-search__clear" aria-label="Clear search" onMouseDown={(e) => e.preventDefault()} onClick={() => { setQ(""); setSearchOpen(true); searchInputRef.current?.focus(); }}>
                  <X aria-hidden="true" />
                </button>
              )}
            </label>
          ) : (
            <button ref={searchBtnRef} type="button" className="pmb-filters__btn pmb-search__btn" onClick={() => setSearchOpen(true)}>
              <Search aria-hidden="true" />
              <span className="pmb-filters__label">Search</span>
            </button>
          )}
          {/* Brand and category live in one Filters panel; "what's missing" comes from the recommendations as a chip */}
          <ListFilters
            brands={multiBrand ? brandNames.map((n) => ({ value: n, count: imported.filter((p) => kitOf(flow.brandOf(p.id)).name === n && (cat === "All categories" || catOf(p.id) === cat)).length })) : []}
            brand={brandOn === "All brands" ? null : brandOn}
            onBrand={(b) => setBrandSel(b ?? "All brands")}
            categories={catOptions}
            category={cat === "All categories" ? null : cat}
            onCategory={(c) => setCat(c ?? "All categories")}
            results={rows.length}
          />
          <SortMenu value={sort} onChange={setSort} />
        </div>
        {view !== "all" && <p className="pm-caption pmb-viewhint">{viewHint[view]}</p>}
        {(band || issue !== "any" || pick || brandOn !== "All brands" || cat !== "All categories") && (
          <div className="pmb-filterchips">
            {brandOn !== "All brands" && (
              <button className="pmb-fchip" onClick={() => setBrandSel("All brands")}>
                {brandOn} <X aria-hidden="true" />
                <span className="pm-sr-only"> (remove filter)</span>
              </button>
            )}
            {cat !== "All categories" && (
              <button className="pmb-fchip" onClick={() => setCat("All categories")}>
                {cat} <X aria-hidden="true" />
                <span className="pm-sr-only"> (remove filter)</span>
              </button>
            )}
            {band && (
              <button className="pmb-fchip" onClick={() => setBand(null)}>
                {bandName[band]} score <X aria-hidden="true" />
                <span className="pm-sr-only"> (remove filter)</span>
              </button>
            )}
            {issue !== "any" && (
              <button className="pmb-fchip" onClick={() => setIssue("any")}>
                {fixes[issue].action} <X aria-hidden="true" />
                <span className="pm-sr-only"> (remove filter)</span>
              </button>
            )}
            {pick && (
              <button className="pmb-fchip" onClick={() => setPick(null)}>
                {pick.label} <X aria-hidden="true" />
                <span className="pm-sr-only"> (remove filter)</span>
              </button>
            )}
            <span className="pm-caption" aria-live="polite">
              {rows.length} listing{rows.length === 1 ? "" : "s"}
            </span>
          </div>
        )}

        <div className="pmb-rows" role="table" aria-label="Listings">
          <div className="pmb-row pmb-row--head" role="row">
            <span role="columnheader">
              <Checkbox
                label="Select all shown"
                hideLabel
                checked={allSel}
                indeterminate={someSel}
                onChange={(v) => setSelected(v ? [...new Set([...selected, ...rows.map((r) => r.id)])] : selected.filter((id) => !rows.some((r) => r.id === id)))}
              />
            </span>
            <span role="columnheader">
              Product · <ListAI /> category
            </span>
            <span role="columnheader">Score</span>
            <span role="columnheader">Can improve</span>
            <span role="columnheader">Status</span>
            <span role="columnheader" className="pm-sr-only">
              Open
            </span>
          </div>
          {rows.map((p) => {
            const it = items[p.id];
            const live = flow.liveScore(p.id);
            const pending = flow.pendingScore(p.id);
            const hint = flow.brandHint(p.id);
            return (
              <div key={p.id} role="row" className={cx("pmb-row", selected.includes(p.id) && "is-selected")} onClick={() => setPeek(p.id)}>
                <span role="cell">
                  <Checkbox
                    label={`Select ${p.name}`}
                    hideLabel
                    checked={selected.includes(p.id)}
                    onChange={() => setSelected((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}
                  />
                </span>
                <span role="cell" className="pmb-row__product">
                  <Thumb name={p.name} />
                  <span>
                    <span className="pm-title-sm pmb-ellipsis">
                      {p.name}
                      {it.isNew && <span className="pmb-pill is-new">New</span>}
                    </span>
                    <span className="pmb-row__meta">
                      {multiBrand && (
                        <span className={cx("pmb-row__brand", hint && "is-unsure")} title={hint ? `Looks like it belongs to ${kitOf(hint).name}. Open to check.` : "Associated brand"}>
                          {kitOf(flow.brandOf(p.id)).name}
                          {hint && <span className="pmb-cat-tag__q">Check brand</span>}
                        </span>
                      )}
                      <CategoryTag c={it.category} confirmed={it.categoryConfirmed} />
                      {it.changedOnAmazon && (
                        <span className="pmb-changed" title={it.changedOnAmazon}>
                          <RefreshCw aria-hidden="true" /> Changed on Amazon
                        </span>
                      )}
                    </span>
                  </span>
                </span>
                <span role="cell">
                  <ScoreCell value={live} next={pending !== live ? pending : undefined} />
                </span>
                <span role="cell">
                  {flow.withPro(p.id) ? <span className="pmb-muted">Our team is on it</span> : <IssueChips ids={[...(flow.needsPhotos(p.id) ? (["angle"] as FixId[]) : []), ...flow.openIssues(p.id), ...flow.proIssues(p.id)]} />}
                </span>
                <span role="cell">
                  {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status === "approved" && !flow.canPublish(it.id) ? "designer" : it.status} scheduled={flow.isScheduled(it.id)} />}
                </span>
                <span role="cell" className="pmb-row__go">
                  <ChevronRight aria-hidden="true" />
                </span>
              </div>
            );
          })}
          {rows.length === 0 && (
            <div className="pmb-empty">
              {bandGone ? (
                <>
                  <CircleCheck className="pmb-ok" aria-hidden="true" />
                  <p className="pm-title-sm">No {bandName[band].toLowerCase()} listings left</p>
                  <p className="pm-caption">{band === "high" ? "None of your listings on Amazon score High right now." : "They've all moved up. Nice work."}</p>
                  <Button size="sm" onClick={() => showListings({})}>
                    Show all listings
                  </Button>
                </>
              ) : (
                <>
                  <p className="pm-title-sm">No listings match</p>
                  {filtered && (
                    <Button size="sm" onClick={() => showListings({})}>
                      Clear filters
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {selected.length > 0 && (
        <div className="pmb-bulk" role="region" aria-label="Bulk actions">
          <span>
            <strong>{selected.length}</strong> selected
          </span>
          <button className="pmb-bulk__clear" onClick={() => setSelected([])} aria-label="Clear selection">
            <X aria-hidden="true" />
          </button>
          <span className="pmb-grow" />
          {/* Say why, rather than offer only a disabled button (2026-12-06) */}
          {!selectable.length && !proPicked.length && <span className="pm-caption">Nothing to improve on these right now</span>}
          <Button
            variant="ai"
            disabled={!selectable.length}
            onClick={() => {
              setFix({ ids: selectable, fix: "all", title: `Improve ${selectable.length} selected listing${selectable.length > 1 ? "s" : ""}` });
              setSelected([]);
            }}
          >
            Improve {selectable.length} with ListAI
          </Button>
          {/* Listings that only need Pro touch (video, Premium A+) no longer leave the bar with nothing to do (2026-12-06) */}
          {proPicked.length > 0 && (
            <Button
              variant="secondary"
              className="pmb-bulk__pro"
              icon={<Gem />}
              onClick={() => {
                setBulkPro({ ids: proPicked });
                setSelected([]);
              }}
            >
              Send {proPicked.length} for Pro touch
            </Button>
          )}
        </div>
      )}

      <QuickView
        id={peek}
        onClose={() => setPeek(null)}
        onFix={(r) => {
          setFixFrom(peek);
          setPeek(null);
          setFix(r);
        }}
        onPro={(focus) => peek && setPkg({ id: peek, focus })}
        onExtras={() => peek && setExtrasFor(peek)}
        onPhotos={() => peek && setPhotos([peek])}
      />
      {extrasFor && <ExtrasOrder id={extrasFor} onClose={() => setExtrasFor(null)} />}
      {fix && (
        <FixDrawer
          request={fix}
          onClose={() => {
            setFix(null);
            setFixFrom(null);
          }}
          onBack={
            fixFrom
              ? {
                  label: flow.product(fixFrom).name,
                  go: () => {
                    markDrawerBack();
                    setFix(null);
                    setPeek(fixFrom);
                    setFixFrom(null);
                  },
                }
              : undefined
          }
        />
      )}
      {pkg && <CustomPackage id={pkg.id} focus={pkg.focus} onClose={() => setPkg(null)} onFixFirst={() => setFix({ ids: [pkg.id], fix: "all", title: `Improve ${flow.product(pkg.id).name}` })} />}
      {photos && <AddPhotos ids={photos} onClose={() => setPhotos(null)} />}
      {bulkPro && <BulkPro f={bulkPro.f} ids={bulkPro.ids} onClose={() => setBulkPro(null)} />}
    </div>
  );
}

/* ── Listing health ──────────────────────────────────────
   One heading over two equal halves: how listings split by score (bar = parts of a whole)
   and the catalogue score (ring = one value out of 97). "How scores work" explains both, so it
   sits in the card header. Under the score there is exactly one status line, the most relevant:
   improvements waiting to publish › a recent change › what's reachable. The ring shows the
   target as a light arc, so the gap is visible without more words. */

function Health({ reveal = false, active, onBand, drafts }: { reveal?: boolean; active: Band | null; onBand: (b: Band) => void; drafts: number }) {
  const flow = useFlow();
  const ids = flow.countedIds;
  const bands: Record<Band, number> = { low: 0, mid: 0, high: 0 };
  ids.forEach((id) => bands[scoreBand(flow.liveScore(id))]++);
  const shownBands: Record<Band, number> = { low: useCountUp(bands.low, reveal), mid: useCountUp(bands.mid, reveal), high: useCountUp(bands.high, reveal) };
  const potential = Math.round(
    ids.reduce((t, id) => {
      let a = flow.pendingAssets(id);
      flow.openIssues(id).forEach((f) => (a = applyFix(a, f)));
      return t + scoreOf(a);
    }, 0) / (ids.length || 1),
  );
  const waiting = ids.filter((id) => scoreOf(flow.pendingAssets(id)) > flow.liveScore(id)).length;
  // A change counts as recent until it's dismissed from Next steps, and only if it moved the score.
  const last = flow.state.log.length > flow.state.seenLog ? flow.state.log[0] : null;
  const moved = last && last.to !== last.from ? last : null;

  let line: ReactNode;
  let full: string;
  let target = potential;
  if (flow.projected > flow.score) {
    target = flow.projected;
    full = `${flow.projected} once ${waiting} improved listing${waiting === 1 ? " goes" : "s go"} live`;
    line = (
      <span className="pmb-health__line pmb-ai-text">
        <TrendingUp aria-hidden="true" />
        <span className="pmb-health__linetext">
          <strong>{flow.projected}</strong> once {waiting} improved listing{waiting === 1 ? " goes" : "s go"} live
        </span>
      </span>
    );
  } else if (moved) {
    const up = moved.to > moved.from;
    full = `${up ? "+" : "−"}${Math.abs(moved.to - moved.from)} · ${moved.text}`;
    line = (
      <span className="pmb-health__line">
        <strong className={up ? "is-up" : "is-down"}>
          {up ? <TrendingUp aria-hidden="true" /> : <TrendingDown aria-hidden="true" />} {up ? "+" : "−"}
          {Math.abs(moved.to - moved.from)}
        </strong>
        <span className="pmb-health__linetext">· {moved.text}</span>
      </span>
    );
  } else {
    full = `Up to ${potential} with all recommendations`;
    line = (
      <span className="pmb-health__line">
        <span className="pmb-health__linetext">
          Up to <strong>{potential}</strong> with all recommendations
        </span>
      </span>
    );
  }

  return (
    <section className="pm-card pmb-health" aria-labelledby="health-t">
      <div className="pmb-health__head">
        <h2 id="health-t" className="pm-title-md">
          Listing health
        </h2>
        <HowScoring />
      </div>

      <div className="pmb-health__main">
        <div className="pmb-health__top">
          <h3 className="pm-overline">Listings by score</h3>
        </div>
        {/* Bar in the score colours with each count on it; clicking a band filters the table */}
        <div className="pmb-bands" role="group" aria-label="Listings by score">
          {(["low", "mid", "high"] as Band[]).map((b) =>
            bands[b] ? (
              // Each band says on hover (or keyboard focus) that it opens those listings, instead of a standing
              // "Pick a band to see them" line above the bar (2026-12-06)
              <Tooltip
                key={b}
                className="pmb-bands__tip"
                style={{ flexGrow: bands[b] }}
                content={
                  active === b
                    ? `Showing these ${bands[b]} in the table. Click again to show all listings.`
                    : `${bands[b]} ${bandName[b]} listing${bands[b] > 1 ? "s" : ""} (${b === "low" ? "0–30" : b === "mid" ? "31–70" : `71–${CAP}`}). Click to see them in the table.`
                }
              >
                <button
                  className={cx("pmb-bands__seg", `is-${b}`)}
                  onClick={() => onBand(b)}
                  aria-pressed={active === b}
                  aria-label={`${bands[b]} ${bandName[b]} listings`}
                >
                  <span aria-hidden="true">{shownBands[b]}</span>
                </button>
              </Tooltip>
            ) : null,
          )}
        </div>
        {/* Legend only explains colours and ranges; the bar itself is what you click */}
        <ul className="pmb-bands__legend">
          {(["low", "mid", "high"] as Band[]).map((b) => (
            <li key={b} className={`is-${b}`}>
              {bandName[b]} · {b === "low" ? "0–30" : b === "mid" ? "31–70" : `71–${CAP}`}
            </li>
          ))}
          {drafts > 0 && <li className="is-draft">{drafts} draft{drafts > 1 ? "s" : ""} not on Amazon yet</li>}
        </ul>
      </div>

      <div className="pmb-health__score">
        <h3 className="pm-overline pmb-health__label">
          Catalogue score
          {/* Its own explanation, right where the question comes up: why the number moves only on publish */}
          <Tooltip content={`Out of ${CAP}. Drafts join once they're published, and it only moves when changes go live, so it always reflects what shoppers see.`}>
            <button className="pmb-info" aria-label="How the catalogue score works">
              <Info aria-hidden="true" />
            </button>
          </Tooltip>
        </h3>
        <div className="pmb-health__scorebody">
          <TargetRing value={flow.score} target={target} waiting={target === flow.projected && flow.projected > flow.score} reveal={reveal} />
          <div className="pmb-health__scoretext">
            <p className="pm-caption" title={full} aria-live="polite">
              {line}
            </p>
            <p className="pm-caption pmb-health__note">Average of listings live on Amazon</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Score ring with the reachable score drawn as a purple hatched arc ahead of the current one, the same hatch as the
 *  listing score bar on the product page and the score bars in the listings table. */
// Same rule as the score bars (2026-12-06): full hatch = improvements made but not live yet, lighter hatch = what
// ListAI could still add. `waiting` says which one the arc shows.
function TargetRing({ value, target, waiting = false, size = 72, stroke = 8, reveal = false }: { value: number; target: number; waiting?: boolean; size?: number; stroke?: number; reveal?: boolean }) {
  const shown = useCountUp(value, reveal);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const at = (v: number) => c * (1 - Math.min(v, CAP) / CAP);
  const hatch = `pmb-hatch-${useId().replace(/:/g, "")}`;
  return (
    <div className={cx("pm-score", `pm-score--${scoreBand(value)}`, "pmb-tring")} style={{ width: size, height: size }} role="img" aria-label={`Catalogue score ${value} out of ${CAP}${target > value ? `, can reach ${target}` : ""}`}>
      <svg width={size} height={size} aria-hidden="true" style={{ "--c": c } as CSSProperties}>
        <defs>
          {/* 2px purple stripes, 3px gaps: matches the 135° hatch on the score bars */}
          <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="2" height="5" style={{ fill: "var(--pm-ai)" }} />
          </pattern>
        </defs>
        <circle className="pm-score__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        {target > value && <circle className="pmb-tring__target" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={at(target)} style={{ stroke: `url(#${hatch})`, opacity: waiting ? 1 : 0.4 }} />}
        <circle className="pm-score__value" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={at(value)} />
      </svg>
      <div className="pm-score__label" aria-hidden="true">
        <span className="pm-score__num" style={{ fontSize: size * 0.32 }}>{shown}</span>
      </div>
    </div>
  );
}

/** Open/closed state of ListAI recommendations for this visit (resets on reload). */
let recsOpen = false;

/* ── ListAI recommendations ──────────────────────────────────
   One issue, fixed on every listing that has it. Numbered so the ranking is obvious;
   each shows the lift in plain terms (points each, listings that reach a higher band, catalogue score). */

function Recommendations({
  onFix,
  onPro,
  onPhotos,
  onShow,
}: {
  onFix: (r: FixRequest) => void;
  onPro: (r: { f: FixId; ids: string[] }) => void;
  onPhotos: (ids: string[]) => void;
  onShow: (f: FixId, pick?: { ids: string[]; label: string }) => void;
}) {
  const flow = useFlow();
  const { items } = flow.state;
  const [more, setMore] = useState(false);
  // Remembered while the prototype stays open, so coming back from a listing doesn't fold it again
  const [open, setOpenState] = useState(recsOpen);
  const setOpen = (fn: (o: boolean) => boolean) => setOpenState((o) => (recsOpen = fn(o)));
  const total = flow.countedIds.length || 1;
  // Drafts stay separate: not in any recommendation (ListAI, photos, Pro touch) until they're published and join the
  // catalogue. They're improved from their own drawer and product page. (2026-12-06)
  const listed = useMemo(() => flow.products.filter((p) => !items[p.id]?.draft), [flow.products, items]);
  // On a phone the recommendations are for reading: what's wrong and what each fix is worth. Running them is a desk job.
  const mobile = useIsMobile();

  const recs = useMemo(
    () =>
      fixOrder
        .map((f) => {
          const ids = listed.filter((p) => flow.fixable(p.id) && flow.openIssues(p.id).includes(f)).map((p) => p.id);
          const gains = ids.map((id) => {
            const now = flow.pendingScore(id);
            return { now, next: now + flow.gain(id, f), counted: !items[id].draft };
          });
          const lift = gains.filter((g) => g.counted).reduce((a, g) => a + g.next - g.now, 0) / total;
          const up = gains.filter((g) => scoreBand(g.next) !== scoreBand(g.now)).length;
          const pts = gains.map((g) => g.next - g.now);
          const lo = Math.min(...pts);
          const hi = Math.max(...pts);
          return { f, ids, lift, up, range: lo === hi ? `+${hi}` : `+${lo} to +${hi}`, label: actionFor(f, ids.map((id) => flow.pendingAssets(id))) };
        })
        .filter((r) => r.ids.length)
        .sort((a, b) => b.lift - a.lift),
    [flow, items, total, listed],
  );
  const everything = listed.filter((p) => flow.fixable(p.id)).map((p) => p.id);
  // Only listings ListAI can't touch right now: being generated or published, or locked with Pro touch. Listings
  // waiting for review CAN take more fixes (they're in the rows above), so they're not "excluded". (2026-12-05)
  const busy = listed.filter((p) => items[p.id] && (["generating", "publishing"].includes(items[p.id].status) || flow.withPro(p.id))).length;
  // What only our team makes: a product video and Premium A+. Credits, so they're offered apart from the free AI fixes.
  const pros = (["video", "aplus"] as FixId[])
    .map((f) => {
      const ids = listed.filter((p) => canOrderPro(flow, p.id) && flow.proIssues(p.id).includes(f)).map((p) => p.id);
      // Listings already with Pro touch for something else still need this, but can only order it after delivery
      // (one Pro order per listing at a time). Keep them visible instead of letting the row vanish. (2026-12-05)
      const later = listed
        .filter((p) => {
          const it = items[p.id];
          if (!it || !flow.withPro(p.id) || it.designer.includes(f)) return false;
          const a = flow.pendingAssets(p.id);
          return f === "aplus" ? a.aplus === "basic" && gainOf(a, f, "premium") > 0 : gainOf(a, f) > 0;
        })
        .map((p) => p.id);
      const due = later.length ? items[later[0]].pro?.due : undefined;
      const pts = ids.map((id) => gainOf(flow.pendingAssets(id), f, f === "aplus" ? "premium" : "basic"));
      const lo = Math.min(...pts);
      const hi = Math.max(...pts);
      return { f, ids, later, due, range: lo === hi ? `+${hi}` : `+${lo} to +${hi}`, credits: ids.reduce((a, id) => a + proCredits(flow.pendingAssets(id), f), 0) };
    })
    .filter((r) => r.ids.length || r.later.length);
  // Product angles: only the seller has these photos, so they're asked for, not offered as an AI fix.
  const photoIds = listed.filter((p) => ["new", "live", "review", "approved"].includes(items[p.id].status) && flow.needsPhotos(p.id)).map((p) => p.id);
  const photoNote = photoIds.length > 0 && (
    <div className="pmb-recs__group pmb-recs__group--photos">
      <p className="pm-overline pm-inline-icon">
        <Camera aria-hidden="true" /> Your photos · only you can add these
      </p>
    <div className="pmb-recs__photos pmb-hoverzone">
      <span className="pmb-rec__icon">
        <FixIcon id="angle" />
      </span>
      <div>
        <p className="pm-title-sm">
          {photoIds.length} listing{photoIds.length > 1 ? "s need" : " needs"} more product angles
        </p>
        <p className="pm-caption">Upload a folder (matched by SKU or ASIN in the file name), or shoot them with Do My Shoot.</p>
      </div>
      <div className="pmb-rec__act">
        <Button size="sm" variant="ghost" className="pmb-reveal" onClick={() => onShow("angle", { ids: photoIds, label: "Add product angles" })}>
          See listings
        </Button>
        {!mobile && (
          <Button size="sm" icon={<Upload />} onClick={() => onPhotos(photoIds)}>
            Add photos
          </Button>
        )}
      </div>
    </div>
    </div>
  );
  const proList = pros.length > 0 && (
    <div className="pmb-recs__pro">
      <p className="pm-overline pm-inline-icon">
        <Gem aria-hidden="true" /> Pro touch · made by our team · ready in 48 hours
      </p>
      <ul>
        {pros.map((r) => (
          <li key={r.f} className="pmb-rec is-pro pmb-hoverzone">
            <span className="pmb-rec__icon">
              <FixIcon id={r.f} />
            </span>
            <div className="pmb-rec__body">
              <p className="pm-title-sm">
                {r.f === "video" ? "Add a product video" : "Upgrade to Premium A+"} on {(r.ids.length || r.later.length)} listing{(r.ids.length || r.later.length) > 1 ? "s" : ""}
              </p>
              {r.ids.length === 0 ? (
                <p className="pm-caption pm-inline-icon pmb-rec__later">
                  <Clock aria-hidden="true" />
                  <span>
                    With Pro touch for {r.f === "video" ? "Premium A+" : "a video"} now. You can order this once it&rsquo;s delivered{r.due ? `, by ${r.due}` : ""}.
                  </span>
                </p>
              ) : (
              <ul className="pmb-rec__impact">
                <li>
                  <strong>{r.range}</strong> pts{r.ids.length > 1 ? " each" : ""}
                </li>
                <li>
                  <strong>{r.credits}</strong> credits · 48 hours
                </li>
                {r.later.length > 0 && <li>+{r.later.length} more after their current Pro touch</li>}
              </ul>
              )}
            </div>
            {/* Same as every group: its own action always shown, "See listings" on hover or focus (always on touch) */}
            <div className="pmb-rec__act">
              <Button size="sm" variant="ghost" className={cx(r.ids.length > 0 && "pmb-reveal")} onClick={() => onShow(r.f, { ids: r.ids.length ? r.ids : r.later, label: `${r.f === "video" ? "Add a product video" : "Upgrade to Premium A+"} · Pro touch` })}>
                See listings
              </Button>
              {!mobile && r.ids.length > 0 && (
                <Button size="sm" icon={<Gem />} onClick={() => onPro({ f: r.f, ids: r.ids })}>
                  Send {r.ids.length} for Pro touch
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  // Nothing left anywhere: one quiet line, no toggle (there's nothing to show)
  if (!recs.length && !proList && !photoNote) {
    return (
      <section className="pm-card pmb-recs is-empty">
        <CircleCheck className="pmb-ok" aria-hidden="true" />
        <p className="pm-title-sm">Nothing left to raise. Every listing is at its best or being worked on.</p>
      </section>
    );
  }

  const shown = more ? recs : recs.slice(0, 3);
  // Round once, at the end: the rounded catalogue score plus each fix's fraction drifted by 1 when a fix ran
  // (76 before "Improve A+ modules", 75 after, with nothing lost). (2026-12-06)
  const exact = flow.countedIds.reduce((t, id) => t + flow.pendingScore(id), 0) / (flow.countedIds.length || 1);
  const reach = Math.min(CAP, Math.round(exact + recs.reduce((t, r) => t + r.lift, 0)));
  // With Pro touch too: every counted listing after its free ListAI fixes, plus video and Premium A+ where our team can
  // make them (angles left out: only the seller has those photos)
  const proReach = pros.length
    ? Math.round(
        flow.countedIds.reduce((t, id) => {
          let a = flow.pendingAssets(id);
          flow.openIssues(id).forEach((f) => (a = applyFix(a, f)));
          // After the free fixes every listing has basic A+, so Premium A+ is measured from there (as the product page does)
          if (canOrderPro(flow, id)) {
            a = applyFix(a, "video");
            a = applyFix(a, "aplus", "premium");
          }
          return t + Math.min(CAP, scoreOf(a));
        }, 0) / total,
      )
    : 0;
  const ways = recs.length + (photoIds.length ? 1 : 0) + pros.length;

  return (
    <section className={cx("pm-card pmb-recs", open && "is-open")} aria-labelledby="recs-t">
      {/* Collapsed by default: the header is one button that opens the full list (disclosure pattern) */}
      <h2 id="recs-t" className="pmb-recs__h">
        <button className="pmb-recs__toggle" aria-expanded={open} aria-controls="recs-body" onClick={() => setOpen((o) => !o)}>
          <span className="pmb-recs__titles">
            <span className="pm-overline">Recommendations</span>
            <span className="pm-title-md">Raise your catalogue score</span>
            {!open &&
              (recs.length ? (
                <span className="pm-caption">
                  <strong>{ways}</strong> way{ways > 1 ? "s" : ""} to improve · free ListAI fixes can take your catalogue to <strong className="pmb-ai-text">{reach}</strong>
                  {proReach > reach && (
                    <>
                      , with Pro touch up to <strong>{proReach}</strong>
                    </>
                  )}
                </span>
              ) : (
                // Same header once ListAI is done: what's left, and what it's worth
                <span className="pm-caption">
                  ListAI has done everything it can · What&apos;s left: {photoNote && proList ? "your photos and Pro touch" : photoNote ? "your photos" : "Pro touch"}
                  {proReach > reach && (
                    <>
                      , up to <strong>{proReach}</strong>
                    </>
                  )}
                </span>
              ))}
          </span>
          <span className="pmb-recs__chev">
            {open ? "Hide" : "Show"} <ChevronDown className={cx(open && "is-flip-y")} aria-hidden="true" />
          </span>
        </button>
      </h2>

      {open && (
      <div id="recs-body" className="pmb-recs__body">
      <div className="pmb-recs__group pmb-recs__group--ai">
      {recs.length > 0 ? (
      <>
      <div className="pmb-recs__head">
        <div>
          {/* What it's worth sits with the group's name; the line below says how it works, in one short sentence */}
          <p className="pmb-recs__aihead">
            <span className="pm-overline pm-inline-icon pmb-ai-text">
              <ListAIIcon /> <ListAI /> · free
            </span>
            <span className="pmb-recs__reach">
              Catalogue can reach <strong className="pmb-ai-text">{reach}</strong>
            </span>
          </p>
          <p className="pm-caption">
            Each fix runs on every listing that needs it, biggest lift first.
            {busy > 0 && ` ${busy} listing${busy > 1 ? "s" : ""} with changes in progress aren't included.`}
          </p>
        </div>
        {mobile && (
          <DesktopNote
            compact
            title="Improve listings on your computer"
            text="Running ListAI fixes needs a bigger screen to check what changes. Here you can see what's holding listings back, review changes and publish."
          />
        )}
        {everything.length > 1 && !mobile && (
          <div className="pmb-recs__all">
            <Button variant="ai" onClick={() => onFix({ ids: everything, fix: "all", title: `Apply all recommendations` })}>
              Apply all · {everything.length} listings
            </Button>
          </div>
        )}
      </div>

      <ol className="pmb-recs__list">
        {shown.map((r, i) => (
          <li key={r.f} className={cx("pmb-rec pmb-hoverzone", i === 0 && "is-top")}>
            <span className="pmb-rec__icon">
              <FixIcon id={r.f} />
            </span>
            <div className="pmb-rec__body">
              <p className="pm-title-sm">
                {r.label} on {r.ids.length} listing{r.ids.length > 1 ? "s" : ""}
                {i === 0 && <span className="pmb-pill is-ai">Biggest lift</span>}
              </p>
              <ul className="pmb-rec__impact">
                <li>
                  <strong>{r.range}</strong> pts{r.ids.length > 1 ? " each" : ""}
                </li>
                {r.up > 0 && (
                  // "Band" is the score range shown in Listing health; the tip spells it out for a first-time reader
                  <li className="pmb-rec__band">
                    <strong>{r.up}</strong> reach{r.up === 1 ? "es" : ""} a higher band
                    <Tooltip
                      content={`Score bands: Low 0–30, Medium 31–70, High 71–97. ${r.up} of these ${r.ids.length} listings gain enough points to move into the next band, so the Listing health bar shifts too.`}
                    >
                      <button type="button" className="pmb-info" aria-label="What a higher band means">
                        <Info aria-hidden="true" />
                      </button>
                    </Tooltip>
                  </li>
                )}
                <li>
                  Catalogue score <strong className="pmb-ai-text">+{Math.max(1, Math.round(r.lift))}</strong>
                </li>
                <li>Free · ~2 min</li>
              </ul>
            </div>
            <div className="pmb-rec__act">
              <Button size="sm" variant="ghost" className="pmb-reveal" onClick={() => onShow(r.f, { ids: r.ids, label: r.label })}>
                See listings
              </Button>
              {!mobile && (
                <Button size="sm" variant="secondary" className="is-ai" onClick={() => onFix({ ids: r.ids, fix: r.f, title: `${r.label} on ${r.ids.length} listing${r.ids.length > 1 ? "s" : ""}` })}>
                  Fix {r.ids.length}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {recs.length > 3 && (
        <button className="pmb-link pmb-recs__more" aria-expanded={more} onClick={() => setMore((m) => !m)}>
          {more ? "Show fewer" : `Show all ${recs.length}`} <ChevronDown className={cx(more && "is-flip-y")} aria-hidden="true" />
        </button>
      )}
      </>
      ) : (
        // ListAI keeps its place in the order (ListAI → your photos → Pro touch), stating it's done
        <>
          <p className="pmb-recs__aihead">
            <span className="pm-overline pm-inline-icon pmb-ai-text">
              <ListAIIcon /> <ListAI /> · free
            </span>
          </p>
          <p className="pmb-recs__done">
            <CircleCheck className="pmb-ok" aria-hidden="true" /> Done: ListAI has made everything it can for free.
          </p>
        </>
      )}
      </div>
      {photoNote}
      {proList}
      </div>
      )}
    </section>
  );
}

/* ── Quick view: why a listing scores what it does ────── */

function QuickView({
  id,
  onClose,
  onFix,
  onPro,
  onExtras,
  onPhotos,
}: {
  id: string | null;
  onClose: () => void;
  onFix: (r: FixRequest) => void;
  onPro: (focus?: FixId | "pro") => void;
  /** Nothing left for Pro touch to score: more assets from our team, for credits (no score change). */
  onExtras: () => void;
  onPhotos: () => void;
}) {
  const flow = useFlow();
  const mobile = useIsMobile();
  if (!id) return null;
  const p = flow.product(id);
  const it = flow.state.items[id];
  const live = flow.liveScore(id);
  const pending = flow.pendingScore(id);
  const assets = flow.pendingAssets(id);
  const missing = flow.openIssues(id);
  const reach = flow.reachOf(id);
  const canFix = flow.fixable(id);
  const pro = flow.withPro(id);
  const orderable = canOrderPro(flow, id);
  // Something only our team makes is still open: a video, Premium A+ (as an upgrade or instead of Basic)
  const canSendPro = orderable && !mobile && (flow.proIssues(id).length > 0 || assets.aplus === "none");

  return (
    <Drawer
      open
      onClose={onClose}
      title={p.name}
      description={<>{flow.idNode(id)} · {titlesFor(p, it.index).before}</>}
      footer={
        <>
          {/* Two link-style actions: open the page, order the Pro parts. Fixing the free parts is the button under the ListAI group */}
          <div className="pmb-footlinks pmb-footlinks--halves">
            {/* A proper button with a forward arrow: it takes you to the next place, the product page */}
            <Button iconAfter={<ArrowRight />} onClick={() => flow.openEditor(id)}>
              Open product page
            </Button>
            {canSendPro ? (
              // Same button and words as the product page header, so Pro touch reads as one action wherever it's offered
              <Tooltip className="pmb-footlinks__tip" content={proTouchTip(reach.pro, pending)}>
                <Button className="pmb-ed__procta" icon={<Gem />} onClick={() => onPro("pro")}>
                  Send for Pro touch
                </Button>
              </Tooltip>
            ) : (
              // Everything our team makes is already there: offer extras (more assets, no score change)
              orderable &&
              !mobile && (
                <Button className="pmb-ed__procta" icon={<Gem />} onClick={onExtras}>
                  Order extras
                </Button>
              )
            )}
          </div>
        </>
      }
    >
      {/* Pro touch: the same pink strip as the product page, pinned to the top of the panel while it scrolls. One line,
          the detail behind the info icon (on touch screens, where tips are off, it shows as a second line) */}
      {pro && (
        <div className="pmb-peekstrip" role="status">
          <span className="pmb-peekstrip__title">
            <Lock aria-hidden="true" /> With Pro touch until {it.pro?.due}.
          </span>
          <Tooltip side="bottom" content="Our team is working from this version, so editing is paused.">
            <button type="button" className="pmb-info pmb-peekstrip__info" aria-label="Our team is working from this version, so editing is paused.">
              <Info aria-hidden="true" />
            </button>
          </Tooltip>
          <span className="pmb-peekstrip__more">Our team is working from this version, so editing is paused.</span>
        </div>
      )}
      {/* What the listing is, first: category, brand and status as chips under the title (same style as the product page header).
          Category opens the picker, Brand opens Details; any check card drops to a full-width line under the chips. */}
      {/* Status first, on its own line */}
      {/* Status on the left; the category on the right, as in its row.
          A ListAI doubt shows here too, in amber with "Check", and opens the product page where it's resolved. */}
      <div className="pmb-peek__status">
        {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status === "approved" && !flow.canPublish(it.id) ? "designer" : it.status} scheduled={flow.isScheduled(it.id)} />}
        {(() => {
          // Category only (the brand stays in the listing row). Unsure: amber with "Check", opens the product page.
          const unsure = it.category.confidence < 80 && !it.categoryConfirmed;
          // Always a way to the product page (where category is changed); a tooltip says so
          const tip = unsure ? "ListAI isn't sure about this category. Open product page to check it" : "Open product page";
          return (
            <Tooltip side="bottom" content={tip}>
              <button className={cx("pmb-peek__meta is-link", unsure && "is-warn")} onClick={() => flow.openEditor(id)} aria-label={`${it.category.main} › ${it.category.sub}. ${tip}`}>
                <CategoryTag c={it.category} confirmed={it.categoryConfirmed} plain />
              </button>
            </Tooltip>
          );
        })()}
      </div>
      {/* Category and brand are decided on the product page, next to the content they change
          (a brand switch rewrites the whole look and copy). The brand already shows in the listing row. */}

      {it.changedOnAmazon && (
        <p className="pmb-note">
          <RefreshCw aria-hidden="true" /> {it.changedOnAmazon}
        </p>
      )}

      {/* Then how good it is. A single listing gets a straight bar; the ring is kept for the catalogue score (an average) */}
      <div className="pmb-peek__score">
        <ListingScore value={pending} live={live} reach={!pro && missing.length > 0 ? reach.free : undefined}>
          {pending !== live && (
            <p className="pm-caption">
              {it.draft ? `Started at ${live} · goes on Amazon when you publish` : `Live on Amazon: ${live} · ${flow.isScheduled(it.id) ? "improvements go live at 2:00 AM" : pro ? "improvements publish after delivery" : "improvements waiting to publish"}`}
            </p>
          )}
          {pro ? (
            <p className="pm-caption pm-inline-icon">
              <Clock aria-hidden="true" /> With Pro touch · ready by {it.pro?.due}. View only until then.
            </p>
          ) : (
            <ReachLines value={pending} reach={reach} canFree={missing.length > 0} />
          )}
        </ListingScore>
      </div>

      {/* Separator: the listing's score (above) vs its parts (below) */}
      <hr className="pmb-peek__sep" />

      <div className="pmb-peek__h">
        <h3 className="pmb-parts-h">Score by part</h3>
        <HowScoring />
      </div>
      <ScoreBreakdown
        a={assets}
        tier={it.tier}
        withPro={it.designer}
        onFix={canFix && !mobile ? (f) => onFix({ ids: [id], fix: f, title: `${actionFor(f, [flow.pendingAssets(id)])} · ${p.name}` }) : undefined}
        onPro={orderable && !mobile ? (f) => onPro(f) : undefined}
        waiting={{ ...(it.shoot ? { angle: "Waiting for photos from Do My Shoot" } : {}), ...revisionWaits(it.revising) }}
        onPhotos={orderable ? onPhotos : undefined}
        compact
        fixLabel="Fix with ListAI"
        groupActions={{
          ai: canFix && !mobile ? { onClick: () => onFix({ ids: [id], fix: "all", title: `Improve ${p.name}` }) } : undefined,
        }}
      />
      {!canFix && ["review", "approved"].includes(it.status) && (
        <p className="pm-caption pmb-peek__note">
          Improvements are waiting for you.{" "}
          <button className="pmb-link" onClick={() => { onClose(); flow.setReview(id); flow.setStage("review"); }}>
            Review changes <ArrowRight aria-hidden="true" />
          </button>
        </p>
      )}
    </Drawer>
  );
}

/* ── Pro touch, many listings at once ─────────────────── */

type Flow = ReturnType<typeof useFlow>;

/** A listing can go to Pro touch when nothing else is working on it and it isn't already with our team. */
export const canOrderPro = (flow: Flow, id: string) => ["new", "live", "review", "approved"].includes(flow.state.items[id]?.status) && !flow.withPro(id);

/** Credits for one Pro touch item on one listing. */
const proCredits = (a: Assets, f: FixId) => creditsFor(a, f, "designer", f === "aplus" ? "premium" : "basic");

/**
 * One item (a product video, or Premium A+) for many listings, each with our team's standard brief.
 * Detailed packages stay per listing. Every listing locks until delivery; ListAI changes still waiting
 * for review are approved first; the listing is frozen until delivery and published once with everything (2026-12-06).
 */
/**
 * Pro touch for many listings. From a recommendation it's one part (`f`) across listings; from a selection in the
 * table (no `f`) each listing gets every part only Pro touch can add to it, video and/or Premium A+ (2026-12-06).
 */
function BulkPro({ f, ids, onClose }: { f?: FixId; ids: string[]; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [showAll, setShowAll] = useState(false);
  const credits = flow.shell.state.credits;
  const picked = !f;
  // A listing takes one Pro touch order at a time (it locks until delivery). So when some of these listings also
  // need the other Pro item, offer it here; otherwise that recommendation would silently vanish for 48 hours. (2026-12-05)
  const other: FixId = f === "video" ? "aplus" : "video";
  const otherWhat = other === "video" ? "a product video" : "Premium A+";
  const alsoIds = ids.filter((id) => flow.proIssues(id).includes(other));
  const [withOther, setWithOther] = useState(false);
  const otherCr = (id: string) => (withOther && alsoIds.includes(id) ? proCredits(flow.pendingAssets(id), other) : 0);
  const per = picked
    ? ids.map((id) => {
        const fs = flow.proIssues(id);
        return { id, fs, cr: fs.reduce((a, x) => a + proCredits(flow.pendingAssets(id), x), 0), both: false };
      })
    : ids.map((id) => ({ id, fs: withOther && alsoIds.includes(id) ? [f!, other] : [f!], cr: proCredits(flow.pendingAssets(id), f!) + otherCr(id), both: withOther && alsoIds.includes(id) }));
  const total = per.reduce((a, x) => a + x.cr, 0);
  const otherTotal = alsoIds.reduce((a, id) => a + proCredits(flow.pendingAssets(id), other), 0);
  const waiting = ids.filter((id) => flow.state.items[id].status === "review");
  const what = f === "video" ? "a product video" : "Premium A+";
  const partsOf = (fs: FixId[]) => fs.map((x) => (x === "video" ? "video" : "Premium A+")).join(" + ");
  const mobile = useIsMobile();
  const send = () => {
    flow.orderPro(
      per.map((x) => ({ id: x.id, fs: x.fs, credits: x.cr })),
      "premium",
    );
    const due = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    notify({ tone: "success", message: `${ids.length} listing${ids.length > 1 ? "s" : ""} sent for Pro touch. Ready to review by ${due}.` });
    onClose();
  };

  if (mobile)
    return (
      <Modal open onClose={onClose} size="sm" title="Pro touch" footer={<Button onClick={onClose}>Close</Button>}>
        <DesktopNote
          title="Send listings for Pro touch on your computer"
          text={`Checking ${ids.length} listings and the credits for each needs a bigger screen. Free ListAI fixes and approvals work here on your phone.`}
        />
      </Modal>
    );

  return (
    <Modal
      open
      onClose={onClose}
      className="pmb-pubmodal"
      title={picked ? `Pro touch for ${ids.length} selected listing${ids.length > 1 ? "s" : ""}` : `Pro touch: ${what} for ${ids.length} listing${ids.length > 1 ? "s" : ""}`}
      description={proTouchWhat}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {total > credits ? (
            <Button
              variant="primary"
              onClick={() => {
                const n = Math.ceil((total - credits) / 100) * 100;
                flow.shell.addCredits(n);
                notify({ tone: "success", message: `${n} credits added (simulated top-up).` });
              }}
            >
              Add {Math.ceil((total - credits) / 100) * 100} credits
            </Button>
          ) : (
            <Button variant="primary" className="is-pro-cta" icon={<Gem />} onClick={send}>
              Send {ids.length} for Pro touch · {total} credits
            </Button>
          )}
        </>
      }
    >
      <ul className="pmb-plan__list">
        {(showAll ? per : per.slice(0, 4)).map((x) => (
          <li key={x.id}>
            <Thumb size={32} name={flow.product(x.id).name} />
            <span className="pm-title-sm pmb-ellipsis">
              {flow.product(x.id).name}
              {picked ? <span className="pm-caption"> · {partsOf(x.fs)}</span> : x.both && <span className="pm-caption"> · + {otherWhat}</span>}
            </span>
            <span className="pm-caption">{x.cr} cr</span>
          </li>
        ))}
      </ul>
      {ids.length > 4 && (
        <button className="pmb-link pmb-recs__more" aria-expanded={showAll} onClick={() => setShowAll((s) => !s)}>
          {showAll ? "Show fewer" : `Show all ${ids.length}`} <ChevronDown className={cx(showAll && "is-flip-y")} aria-hidden="true" />
        </button>
      )}
      {!picked && alsoIds.length > 0 && (
        <div className="pmb-bulkpro__also">
          <Checkbox
            checked={withOther}
            onChange={setWithOther}
            label={`Also add ${otherWhat} to ${alsoIds.length === ids.length ? (ids.length > 1 ? "all of these" : "this listing") : `${alsoIds.length} of these`} · +${otherTotal} credits`}
          />
          <p className="pm-caption">Each listing takes one Pro touch order at a time, so add it now or after this delivery.</p>
        </div>
      )}
      <div className="pmb-bulkpro__notes">
        {waiting.length > 0 && (
          <p className="pm-caption pm-inline-icon">
            <CircleCheck aria-hidden="true" />
            <span>
              {waiting.length} of these {waiting.length > 1 ? "have" : "has"} ListAI changes waiting for review. Sending approves them; they go live together with our team&apos;s work, in one publish after delivery.{" "}
              <button
                className="pmb-link"
                onClick={() => {
                  onClose();
                  flow.setReview(waiting[0]);
                  flow.setStage("review");
                }}
              >
                Review them first
              </button>
            </span>
          </p>
        )}
        <p className="pm-caption pm-inline-icon">
          <Lock aria-hidden="true" />
          <span>Editing pauses on each listing until delivery, because our team works from that version. You can cancel any of them for a full refund until they start (about 1 hour).</span>
        </p>
      </div>
    </Modal>
  );
}
