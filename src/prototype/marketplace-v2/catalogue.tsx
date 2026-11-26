"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, CircleCheck, Clock, Gem, Info, Lock, Pencil, RefreshCw, Search, Sparkles, TrendingUp, Upload, WandSparkles, X } from "lucide-react";
import { Button, ScoreRing, cx, scoreBand } from "../marketplace/components/ui";
import { Checkbox, Segmented, Select, Tooltip } from "../marketplace/components/controls";
import { Drawer, Modal } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { allCategories, applyFix, CAP, creditsFor, fixOrder, fixes, gainOf, proTouchWhat, scoreOf, titlesFor, type Assets, type FixId } from "./data";
import { useFlow } from "./store";
import { CategoryTag, FixIcon, HowScoring, IssueChips, Lift, ScoreBreakdown, ScoreCell, StatusBadge, Thumb } from "./parts";
import { FixDrawer, type FixRequest } from "./fix-drawer";
import { CustomPackage } from "./custom-package";
import { AddPhotos } from "./photos";
import { CategoryField } from "./category";

type View = "all" | "work" | "progress" | "drafts";
type Band = "low" | "mid" | "high";
const bandName: Record<Band, string> = { low: "Low", mid: "Medium", high: "High" };

/** What each list view holds, shown under the tabs so the rules aren't a guess. */
const viewHint: Record<Exclude<View, "all">, string> = {
  work: "Listings on Amazon scoring 70 or below that no one is working on yet, plus any Amazon rejected.",
  progress: "Being improved by AI, waiting for your review, with Pro touch, approved or publishing.",
  drafts: "Not on Amazon yet: drafts from Seller Central and listings made from your photos. They join the catalogue score once published.",
};

export function Catalogue() {
  const flow = useFlow();
  const { items } = flow.state;
  const { products } = flow;
  const [view, setView] = useState<View>("all");
  const [band, setBand] = useState<Band | null>(null);
  const [issue, setIssue] = useState<"any" | FixId>("any");
  const [cat, setCat] = useState("All categories");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [peek, setPeek] = useState<string | null>(null);
  const [fix, setFix] = useState<FixRequest | null>(null);
  /** The listing whose quick view opened the fix panel, so Back returns to it. */
  const [fixFrom, setFixFrom] = useState<string | null>(null);
  const [pkg, setPkg] = useState<{ id: string; focus?: FixId } | null>(null);
  const [bulkPro, setBulkPro] = useState<{ f: FixId; ids: string[] } | null>(null);
  const [photos, setPhotos] = useState<string[] | null>(null);
  const tableRef = useRef<HTMLElement>(null);

  const ready = Object.keys(items).length > 0;
  /** Someone (AI, designers or Amazon) is working on these. A rejected listing waits on the seller, so it's in Needs work instead. */
  const inProgress = ["generating", "review", "designer", "approved", "publishing"];

  const rows = products.filter((p) => {
    const it = items[p.id];
    if (!it) return false;
    const s = flow.liveScore(p.id);
    if (view === "work" && it.status !== "error" && (s > 70 || inProgress.includes(it.status) || it.draft)) return false;
    if (view === "progress" && !inProgress.includes(it.status)) return false;
    if (view === "drafts" && !it.draft) return false;
    if (band && (scoreBand(s) !== band || it.draft)) return false;
    if (issue !== "any" && !(issue === "angle" ? flow.needsPhotos(p.id) : [...flow.openIssues(p.id), ...flow.proIssues(p.id)].includes(issue))) return false;
    if (cat !== "All categories" && `${it.category.main} › ${it.category.sub}` !== cat) return false;
    if (q && !`${p.name} ${p.asin} ${it.sku ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a, b) => Number(items[b.id].status === "error") - Number(items[a.id].status === "error"));
  const drafts = products.filter((p) => items[p.id]?.draft).length;
  /** The chosen band has emptied out (e.g. every Medium listing was published as High), so say so instead of "No listings match". */
  const bandGone =
    band !== null && !products.some((p) => items[p.id] && !items[p.id].draft && !items[p.id].archived && scoreBand(flow.liveScore(p.id)) === band);

  const showListings = (opts: { issue?: FixId; band?: Band }) => {
    setView("all");
    setIssue(opts.issue ?? "any");
    setBand(opts.band ?? null);
    setCat("All categories");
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
  const filtered = view !== "all" || band || issue !== "any" || cat !== "All categories" || q;

  if (!ready) return null;

  return (
    <div className="pmb-cat">
      <Health active={band} onBand={(b) => showListings({ band: b })} drafts={drafts} />
      <Recommendations onFix={setFix} onPro={setBulkPro} onPhotos={setPhotos} onShow={(f) => showListings({ issue: f })} />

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
          <Select size="sm" label="Category" hideLabel value={cat} options={["All categories", ...allCategories]} onChange={setCat} />
          <Select
            size="sm"
            label="Filter by what's missing"
            hideLabel
            value={issue === "any" ? "Any improvement" : fixes[issue].action}
            options={["Any improvement", ...fixOrder.map((f) => fixes[f].action)]}
            onChange={(v) => setIssue(fixOrder.find((f) => fixes[f].action === v) ?? "any")}
          />
          <label className="pmb-search">
            <Search aria-hidden="true" />
            <span className="pm-sr-only">Search listings</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ASIN or SKU" />
          </label>
        </div>
        {view !== "all" && <p className="pm-caption pmb-viewhint">{viewHint[view]}</p>}
        {(band || issue !== "any") && (
          <div className="pmb-filterchips">
            {band && (
              <button className="pmb-fchip" onClick={() => setBand(null)}>
                {bandName[band]} score <X aria-hidden="true" />
              </button>
            )}
            {issue !== "any" && (
              <button className="pmb-fchip" onClick={() => setIssue("any")}>
                {fixes[issue].action} <X aria-hidden="true" />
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
            <span role="columnheader">Product · AI category</span>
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
                  {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status} />}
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
          <Button
            variant="ai"
            icon={<WandSparkles />}
            disabled={!selectable.length}
            onClick={() => {
              setFix({ ids: selectable, fix: "all", title: `Improve ${selectable.length} selected listing${selectable.length > 1 ? "s" : ""}` });
              setSelected([]);
            }}
          >
            Improve {selectable.length} with AI
          </Button>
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
        onPhotos={() => peek && setPhotos([peek])}
      />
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
                    setFix(null);
                    setPeek(fixFrom);
                    setFixFrom(null);
                  },
                }
              : undefined
          }
          onPro={
            fix.ids.length === 1
              ? () => {
                  setFix(null);
                  setFixFrom(null);
                  setPkg({ id: fix.ids[0] });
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
   Leads with how many listings are in good shape (easy to read),
   and explains the catalogue score next to it. */

function Health({ active, onBand, drafts }: { active: Band | null; onBand: (b: Band) => void; drafts: number }) {
  const flow = useFlow();
  const ids = flow.countedIds;
  const bands: Record<Band, number> = { low: 0, mid: 0, high: 0 };
  ids.forEach((id) => bands[scoreBand(flow.liveScore(id))]++);
  const last = flow.state.log[0];
  const potential = Math.round(
    ids.reduce((t, id) => {
      let a = flow.pendingAssets(id);
      flow.openIssues(id).forEach((f) => (a = applyFix(a, f)));
      return t + scoreOf(a);
    }, 0) / (ids.length || 1),
  );

  return (
    <section className="pm-card pmb-health" aria-labelledby="health-t">
      <div className="pmb-health__main">
        <div className="pmb-health__top">
          <h2 id="health-t" className="pm-title-md">
            Listing health
          </h2>
          <p className="pm-caption">
            <strong>{bands.high}</strong> of {ids.length} listings on Amazon score High. Click a band to see them.
          </p>
        </div>
        <div className="pmb-bands" role="group" aria-label="Listings by score">
          {(["low", "mid", "high"] as Band[]).map((b) =>
            bands[b] ? (
              <button key={b} className={cx("pmb-bands__seg", `is-${b}`, active === b && "is-active")} style={{ flexGrow: bands[b] }} onClick={() => onBand(b)} aria-pressed={active === b} aria-label={`${bands[b]} ${bandName[b]} listings`}>
                <span>{bands[b]}</span>
              </button>
            ) : null,
          )}
        </div>
        <ul className="pmb-bands__legend">
          <li className="is-low">Low · 0–30</li>
          <li className="is-mid">Medium · 31–70</li>
          <li className="is-high">High · 71–{CAP}</li>
          {drafts > 0 && <li className="is-draft">{drafts} draft{drafts > 1 ? "s" : ""} not on Amazon yet</li>}
        </ul>
      </div>

      <div className="pmb-health__score">
        <ScoreRing value={flow.score} size={76} />
        <div>
          <p className="pm-title-sm pm-inline-icon">
            Catalogue score
            <Tooltip content={`The average score of every listing that's live on Amazon, out of ${CAP}. Drafts join once they're published. It only moves when changes go live, so it always reflects what shoppers see.`}>
              <button className="pmb-info" aria-label="How the catalogue score works">
                <Info aria-hidden="true" />
              </button>
            </Tooltip>
          </p>
          {flow.projected > flow.score ? (
            <p className="pm-caption pmb-ai-text pm-inline-icon">
              <TrendingUp aria-hidden="true" /> {flow.projected} once your improvements are published
            </p>
          ) : (
            <p className="pm-caption">Can reach {potential} if every recommendation is applied</p>
          )}
          <HowScoring />
          {last && (
            <p className="pm-caption pmb-health__why">
              <Lift from={last.from} to={last.to} /> {last.text}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/* ── AI recommendations ──────────────────────────────────
   One issue, fixed on every listing that has it. Numbered so the ranking is obvious;
   each shows the lift in plain terms (points, listings that move up a band, catalogue score). */

function Recommendations({
  onFix,
  onPro,
  onPhotos,
  onShow,
}: {
  onFix: (r: FixRequest) => void;
  onPro: (r: { f: FixId; ids: string[] }) => void;
  onPhotos: (ids: string[]) => void;
  onShow: (f: FixId) => void;
}) {
  const flow = useFlow();
  const { items } = flow.state;
  const [more, setMore] = useState(false);
  const total = flow.countedIds.length || 1;

  const recs = useMemo(
    () =>
      fixOrder
        .map((f) => {
          const ids = flow.products.filter((p) => flow.fixable(p.id) && flow.openIssues(p.id).includes(f)).map((p) => p.id);
          const gains = ids.map((id) => {
            const now = flow.pendingScore(id);
            return { now, next: now + flow.gain(id, f), counted: !items[id].draft };
          });
          const lift = gains.filter((g) => g.counted).reduce((a, g) => a + g.next - g.now, 0) / total;
          const up = gains.filter((g) => scoreBand(g.next) !== scoreBand(g.now)).length;
          const pts = gains.map((g) => g.next - g.now);
          const lo = Math.min(...pts);
          const hi = Math.max(...pts);
          return { f, ids, lift, up, range: lo === hi ? `+${hi}` : `+${lo}–${hi}` };
        })
        .filter((r) => r.ids.length)
        .sort((a, b) => b.lift - a.lift),
    [flow, items, total],
  );
  const everything = flow.products.filter((p) => flow.fixable(p.id)).map((p) => p.id);
  const busy = flow.products.filter((p) => ["generating", "review", "approved", "designer", "publishing"].includes(items[p.id].status)).length;
  // What only our team makes: a product video and Premium A+. Credits, so they're offered apart from the free AI fixes.
  const pros = (["video", "aplus"] as FixId[])
    .map((f) => {
      const ids = flow.products.filter((p) => canOrderPro(flow, p.id) && flow.proIssues(p.id).includes(f)).map((p) => p.id);
      const pts = ids.map((id) => gainOf(flow.pendingAssets(id), f, f === "aplus" ? "premium" : "basic"));
      const lo = Math.min(...pts);
      const hi = Math.max(...pts);
      return { f, ids, range: lo === hi ? `+${hi}` : `+${lo}–${hi}`, credits: ids.reduce((a, id) => a + proCredits(flow.pendingAssets(id), f), 0) };
    })
    .filter((r) => r.ids.length);
  // Product angles: only the seller has these photos, so they're asked for, not offered as an AI fix.
  const photoIds = flow.products.filter((p) => ["new", "live", "review", "approved"].includes(items[p.id].status) && flow.needsPhotos(p.id)).map((p) => p.id);
  const photoNote = photoIds.length > 0 && (
    <div className="pmb-recs__photos">
      <span className="pmb-rec__icon">
        <FixIcon id="angle" />
      </span>
      <div>
        <p className="pm-title-sm">
          {photoIds.length} listing{photoIds.length > 1 ? "s need" : " needs"} more product angles
        </p>
        <p className="pm-caption">Only you have these photos. Upload a folder (matched by SKU or ASIN in the file name), or shoot them with Do My Shoot.</p>
      </div>
      <div className="pmb-rec__act">
        <Button size="sm" variant="ghost" onClick={() => onShow("angle")}>
          See listings
        </Button>
        <Button size="sm" icon={<Upload />} onClick={() => onPhotos(photoIds)}>
          Add photos
        </Button>
      </div>
    </div>
  );
  const proList = pros.length > 0 && (
    <div className="pmb-recs__pro">
      <p className="pm-overline pm-inline-icon">
        <Gem aria-hidden="true" /> Pro touch · made by our team, ready in 48 hours
      </p>
      <ul>
        {pros.map((r) => (
          <li key={r.f} className="pmb-rec is-pro">
            <span className="pmb-rec__icon">
              <FixIcon id={r.f} />
            </span>
            <div className="pmb-rec__body">
              <p className="pm-title-sm">
                {r.f === "video" ? "Add a product video" : "Upgrade to Premium A+"} on {r.ids.length} listing{r.ids.length > 1 ? "s" : ""}
              </p>
              <ul className="pmb-rec__impact">
                <li>
                  <strong>{r.range}</strong> per listing
                </li>
                <li>
                  <strong>{r.credits}</strong> credits · 48 hours
                </li>
              </ul>
            </div>
            <div className="pmb-rec__act">
              <Button size="sm" icon={<Gem />} onClick={() => onPro({ f: r.f, ids: r.ids })}>
                Send {r.ids.length} for Pro touch
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  if (!recs.length) {
    return (
      <section className={cx("pm-card pmb-recs", !proList && !photoNote && "is-empty")}>
        {proList || photoNote ? (
          <>
            <p className="pm-title-sm pm-inline-icon">
              <CircleCheck className="pmb-ok" aria-hidden="true" /> Free AI has done everything it can. What&apos;s left needs our team.
            </p>
            {photoNote}
            {proList}
          </>
        ) : (
          <>
            <CircleCheck className="pmb-ok" aria-hidden="true" />
            <p className="pm-title-sm">No recommendations right now. Every listing is either covered or being worked on.</p>
          </>
        )}
      </section>
    );
  }

  const shown = more ? recs : recs.slice(0, 3);

  return (
    <section className="pm-card pmb-recs" aria-labelledby="recs-t">
      <div className="pmb-recs__head">
        <div>
          <p className="pm-overline pm-inline-icon pmb-ai-text">
            <Sparkles aria-hidden="true" /> AI recommendations
          </p>
          <h2 id="recs-t" className="pm-title-md">
            Fix one gap across every listing that has it
          </h2>
          <p className="pm-caption">
            Ranked by how much each one lifts your catalogue score. You review every result before it goes to Amazon.
            {busy > 0 && ` ${busy} listing${busy > 1 ? "s" : ""} with changes in progress aren't included.`}
          </p>
        </div>
        {everything.length > 1 && (
          <div className="pmb-recs__all">
            <Button variant="ai" icon={<WandSparkles />} onClick={() => onFix({ ids: everything, fix: "all", title: `Apply all recommendations` })}>
              Apply all · {everything.length} listings
            </Button>
            <span className="pm-caption">Free · catalogue can reach {Math.min(CAP, Math.round(flow.projected + recs.reduce((a, r) => a + r.lift, 0)))}</span>
          </div>
        )}
      </div>

      <ol className="pmb-recs__list">
        {shown.map((r, i) => (
          <li key={r.f} className={cx("pmb-rec pmb-hoverzone", i === 0 && "is-top")}>
            <span className="pmb-rec__rank" aria-hidden="true">
              {i + 1}
            </span>
            <span className="pmb-rec__icon">
              <FixIcon id={r.f} />
            </span>
            <div className="pmb-rec__body">
              <p className="pm-title-sm">
                {fixes[r.f].action} on {r.ids.length} listing{r.ids.length > 1 ? "s" : ""}
                {i === 0 && <span className="pmb-pill is-ai">Biggest lift</span>}
              </p>
              <p className="pm-caption">{fixes[r.f].why}</p>
              <ul className="pmb-rec__impact">
                <li>
                  <strong>{r.range}</strong> per listing
                </li>
                {r.up > 0 && (
                  <li>
                    <strong>{r.up}</strong> move up a band
                  </li>
                )}
                <li>
                  Catalogue score <strong className="pmb-ai-text">+{Math.max(1, Math.round(r.lift))}</strong>
                </li>
                <li>Free · ~2 min</li>
              </ul>
            </div>
            <div className="pmb-rec__act">
              <Button size="sm" variant="ghost" className="pmb-reveal" onClick={() => onShow(r.f)}>
                See listings
              </Button>
              <Button size="sm" variant="secondary" icon={<WandSparkles />} onClick={() => onFix({ ids: r.ids, fix: r.f, title: `${fixes[r.f].action} on ${r.ids.length} listings` })}>
                Fix {r.ids.length}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      {recs.length > 3 && (
        <button className="pmb-link pmb-recs__more" onClick={() => setMore((m) => !m)}>
          {more ? "Show fewer" : `Show ${recs.length - 3} more`} <ChevronDown className={cx(more && "is-flip-y")} aria-hidden="true" />
        </button>
      )}
      {photoNote}
      {proList}
    </section>
  );
}

/* ── Quick view: why a listing scores what it does ────── */

function QuickView({
  id,
  onClose,
  onFix,
  onPro,
  onPhotos,
}: {
  id: string | null;
  onClose: () => void;
  onFix: (r: FixRequest) => void;
  onPro: (focus?: FixId) => void;
  onPhotos: () => void;
}) {
  const flow = useFlow();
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

  return (
    <Drawer
      open
      onClose={onClose}
      width={500}
      title={p.name}
      description={`${flow.idLabel(id)} · ${titlesFor(p, it.index).before}`}
      footer={
        <>
          <Button icon={<Pencil />} onClick={() => flow.openEditor(id)}>
            Open product page
          </Button>
          <span className="pmb-grow" />
          {canFix && (
            <Button variant="ai" icon={<WandSparkles />} onClick={() => onFix({ ids: [id], fix: "all", title: `Improve ${p.name}` })}>
              Fix all with AI
            </Button>
          )}
        </>
      }
    >
      <div className="pmb-peek__score">
        <ScoreRing value={pending} size={80} caption={`/ ${CAP}`} />
        <div>
          <p className={cx("pm-title-sm", `pmb-band-${scoreBand(pending)}`)}>{pending <= 30 ? "Low" : pending <= 70 ? "Medium" : "High"} listing score</p>
          {pending !== live && <p className="pm-caption">Live on Amazon: {live} · improvements waiting to publish</p>}
          {pro ? (
            <p className="pm-caption pm-inline-icon">
              <Clock aria-hidden="true" /> With Pro touch · ready by {it.pro?.due}. View only until then.
            </p>
          ) : missing.length > 0 ? (
            <p className="pm-caption">
              Free AI can reach <Lift from={pending} to={reach.free} />
              {reach.photos > reach.free && ` · with your photos ${reach.photos}`}
              {reach.pro > reach.photos && ` · Pro touch ${reach.pro}`}
            </p>
          ) : reach.pro > pending ? (
            <p className="pm-caption">
              Free AI has done all it can.
              {reach.photos > pending && ` With your photos ${reach.photos}.`}
              {reach.pro > reach.photos && ` Pro touch can reach ${reach.pro}.`}
            </p>
          ) : (
            <p className="pm-caption">Nothing left to improve right now.</p>
          )}
          {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status} />}
        </div>
      </div>

      <div className="pmb-peek__cat">
        <CategoryField id={id} framed locked={["generating", "publishing"].includes(it.status) || flow.withPro(id)} />
      </div>

      {it.changedOnAmazon && (
        <p className="pmb-note">
          <RefreshCw aria-hidden="true" /> {it.changedOnAmazon}
        </p>
      )}

      <div className="pmb-peek__h">
        <p className="pm-overline">What&apos;s holding it back</p>
        <HowScoring />
      </div>
      <ScoreBreakdown
        a={assets}
        tier={it.tier}
        withPro={it.designer}
        onFix={canFix ? (f) => onFix({ ids: [id], fix: f, title: `${fixes[f].action} · ${p.name}` }) : undefined}
        onPro={orderable ? (f) => onPro(f) : undefined}
        onPhotos={orderable ? onPhotos : undefined}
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
 * Detailed packages stay per listing. Every listing locks until delivery; AI changes still waiting
 * for review are approved first, so they can go live with the next publish while the team works.
 */
function BulkPro({ f, ids, onClose }: { f: FixId; ids: string[]; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [showAll, setShowAll] = useState(false);
  const credits = flow.shell.state.credits;
  const per = ids.map((id) => ({ id, cr: proCredits(flow.pendingAssets(id), f) }));
  const total = per.reduce((a, x) => a + x.cr, 0);
  const waiting = ids.filter((id) => flow.state.items[id].status === "review");
  const what = f === "video" ? "a product video" : "Premium A+";
  const send = () => {
    flow.orderPro(
      per.map((x) => ({ id: x.id, fs: [f], credits: x.cr })),
      "premium",
    );
    const due = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    notify({ message: `${ids.length} listing${ids.length > 1 ? "s" : ""} sent for Pro touch. Ready to review by ${due}.` });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      className="pmb-pubmodal"
      title={`Pro touch: ${what} for ${ids.length} listing${ids.length > 1 ? "s" : ""}`}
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
                notify({ message: `${n} credits added (simulated top-up).` });
              }}
            >
              Add {Math.ceil(total - credits)} credits
            </Button>
          ) : (
            <Button variant="primary" icon={<Gem />} onClick={send}>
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
            <span className="pm-title-sm pmb-ellipsis">{flow.product(x.id).name}</span>
            <span className="pm-caption">{x.cr} cr</span>
          </li>
        ))}
      </ul>
      {ids.length > 4 && (
        <button className="pmb-link" onClick={() => setShowAll((s) => !s)}>
          {showAll ? "Show fewer" : `Show all ${ids.length}`}
        </button>
      )}
      <div className="pmb-bulkpro__notes">
        {waiting.length > 0 && (
          <p className="pm-caption pm-inline-icon">
            <CircleCheck aria-hidden="true" />
            <span>
              {waiting.length} of these {waiting.length > 1 ? "have" : "has"} AI changes waiting for review. Sending approves them, so they go live with your next publish while our team works.{" "}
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
