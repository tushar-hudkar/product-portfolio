"use client";

import { useState } from "react";
import { ArrowLeft, ChevronDown, CircleCheck, Wallet, Info, Zap } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Checkbox, Switch, Tooltip } from "../core/components/controls";
import { Drawer, Popover } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { actionFor, fixOrder, fixes, gainOf, parts, unitsOf, type FixId, type Tier } from "./data";
import { fixConfig, useFlow, type FixConfig } from "./store";
import { FixIcon, Lift, ListAI, Thumb } from "./parts";

export type FixRequest = { ids: string[]; fix: FixId | "all"; title: string };

/**
 * Everything needed to start an AI run, in one side sheet: what it will create and what it will achieve.
 * AI only, and free: human work is Pro touch, ordered separately, so "Fix with ListAI" always means AI.
 * Opened from a listing's quick view, it's a second step of that panel: Back returns to the listing.
 */
/** A listing in the fix panel: photo, name and the score this run would give it. */
function ListingCard({ id, cfg }: { id: string; cfg: FixConfig }) {
  const flow = useFlow();
  const p = flow.product(id);
  return (
    <span className="pmb-fixwho__card">
      <Thumb size={32} name={p.name} />
      <span className="pm-title-sm pmb-ellipsis">{p.name}</span>
      <Lift from={flow.pendingScore(id)} to={flow.planFor(id, cfg).after} />
    </span>
  );
}

export function FixDrawer({
  request,
  onClose,
  onBack,
  onDone,
}: {
  request: FixRequest;
  onClose: () => void;
  /** Back to where it was opened from (the listing's quick view). */
  onBack?: { label: string; go: () => void };
  /** After starting the run; defaults to onClose. */
  onDone?: () => void;
}) {
  const flow = useFlow();
  const notify = useToast();
  const { ids: asked } = request;
  const { autoApprove } = flow.state;
  const [cfg, setCfg] = useState<FixConfig>(() => fixConfig(request.fix === "all" ? true : [request.fix]));
  const [showAll, setShowAll] = useState(false);

  const setFix = (f: FixId, patch: Partial<FixConfig[FixId]>) => setCfg((c) => ({ ...c, [f]: { ...c[f], ...patch } }));
  // Only listings this run changes count: with some fixes unticked, a listing may have nothing left to do, so it's
  // not listed, not counted in "Improve N" and not in the average. Scores start from where each listing is now in
  // Dresma (with earlier fixes), not from Amazon, so a +2 redo reads +2, not 29 → 78. (2026-12-06)
  const per = asked.map((id) => ({ id, ...flow.planFor(id, cfg) })).filter((p) => p.ai.length || p.designer.length);
  const nothing = per.length === 0;
  const ids = nothing ? asked : per.map((p) => p.id);
  const total = 0;
  const before = Math.round(ids.reduce((a, id) => a + flow.pendingScore(id), 0) / ids.length);
  const after = nothing ? before : Math.round(per.reduce((a, p) => a + p.after, 0) / per.length);
  const reachHigh = per.filter((p) => p.after > 70).length;
  const visible = fixOrder.filter((f) => asked.some((id) => flow.openIssues(id).includes(f)));
  // One listing already partly improved: reassure that finished work is kept and not charged again.
  const one = ids.length === 1 ? flow.state.items[ids[0]] : null;
  const stillOpen = one ? flow.openIssues(ids[0]) : [];
  const done = one ? parts.filter((x) => one.fixed.includes(x.id) && !stillOpen.includes(x.id)).map((x) => x.label) : [];
  // Done once but room for more (e.g. a second lifestyle view): what exists stays, more is added.
  const topUp = one ? parts.filter((x) => one.fixed.includes(x.id) && stillOpen.includes(x.id)).map((x) => x.label.toLowerCase()) : [];
  const wasApproved = one?.status === "approved";

  const run = () => {
    flow.startRun(ids, cfg, total);
    notify({ message: `ListAI is improving ${ids.length} listing${ids.length > 1 ? "s" : ""}. Results will wait for your review.` });
    (onDone ?? onClose)();
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={
        onBack ? (
          <span className="pmb-drawerback">
            <button className="pm-icon-btn" aria-label={`Back to ${onBack.label}`} onClick={onBack.go}>
              <ArrowLeft aria-hidden="true" />
            </button>
            <span>{request.title}</span>
          </span>
        ) : (
          request.title
        )
      }
      // One fix: say why it's worth doing, at the moment of deciding. All fixes: the rule that covers them.
      description={request.fix === "all" ? "Fixes only apply where a listing actually needs them." : fixes[request.fix].why}
      footer={
        <div className="pmb-fixfoot">
          <div className="pmb-fixfoot__proj">
            <span className="pm-caption">Average score</span>
            <Lift from={before} to={after} />
            <span className="pm-caption">
              · <strong>{reachHigh}</strong> of {ids.length} reach High
            </span>
          </div>
          <div className="pmb-fixfoot__meta pm-caption">
            <span className="pm-inline-icon">
              <Zap aria-hidden="true" /> ListAI ~2 min
            </span>
            <span className="pm-inline-icon">
              <Wallet className="pmb-credit-ico" aria-hidden="true" /> Free, no credits used
            </span>
          </div>
          <Button variant="ai" disabled={nothing} onClick={run}>
            Improve {ids.length} listing{ids.length > 1 ? "s" : ""}
          </Button>
        </div>
      }
    >
      <div className="pmb-fixd">
        {/* Who */}
        <section>
          <p className="pm-overline">{ids.length === 1 ? "1 listing" : `${ids.length} listings`}</p>
          {/* One listing as a card; the rest behind "Show all", an overlay to scan and close, so the decision (what
              ListAI creates, then Improve) stays in view */}
          <div className={cx("pmb-fixwho", showAll && "is-open")}>
            <div className="pmb-fixwho__box">
              <ListingCard id={ids[0]} cfg={cfg} />
              {ids.length > 1 && (
                <button type="button" className="pmb-link pmb-fixwho__all" aria-expanded={showAll} aria-controls="fixwho-list" onClick={() => setShowAll(true)}>
                  Show all {ids.length} <ChevronDown aria-hidden="true" />
                </button>
              )}
            </div>
            {/* "Show all": the same box opens downward over the panel, with every listing; Show fewer, Esc or a click
                outside closes it */}
            <Popover open={showAll} onClose={() => setShowAll(false)} className="pmb-fixwho__pop">
              <div className="pmb-fixwho__box is-head">
                <span className="pm-title-sm">{ids.length} listings</span>
                <button type="button" className="pmb-link pmb-fixwho__all" aria-expanded={showAll} aria-controls="fixwho-list" onClick={() => setShowAll(false)}>
                  Show fewer <ChevronDown aria-hidden="true" className="is-flip-y" />
                </button>
              </div>
              <ul className="pmb-fixwho__list" id="fixwho-list">
                {ids.map((id) => (
                  <li key={id}>
                    <ListingCard id={id} cfg={cfg} />
                  </li>
                ))}
              </ul>
            </Popover>
          </div>
        </section>

        {(done.length > 0 || topUp.length > 0 || wasApproved) && (
          <section className="pmb-kept" aria-label="What happens to work already done">
            <CircleCheck aria-hidden="true" />
            <div>
              <p className="pm-title-sm">What&apos;s already made stays as it is</p>
              <p className="pm-caption">
                {done.length > 0 && `${done.length > 3 ? `The ${done.length} parts already done` : listOf(done)} won't be redone. `}
                {topUp.length > 0 && `Your existing ${listOf(topUp)} stay and more are added. `}
                {(done.length > 0 || topUp.length > 0) && "Only what's missing is created. "}
                {wasApproved && "This listing goes back to review so you can check the new changes before they're published."}
              </p>
            </div>
          </section>
        )}

        {/* What */}
        <section>
          <p className="pm-overline">
            What <ListAI /> will create
          </p>
          <ul className="pmb-fixes">
            {visible.map((f) => {
              const ids_ = ids.filter((id) => flow.openIssues(id).includes(f));
              const n = ids_.length;
              const pf = cfg[f];
              const tier: Tier = "basic";
              const pts = ids_.map((id) => gainOf(flow.pendingAssets(id), f, tier));
              const lo = Math.min(...pts);
              const hi = Math.max(...pts);
              const items = ids_.reduce((a, id) => a + (f === "aplus" ? 1 : unitsOf(flow.pendingAssets(id), f)), 0);
              const label = actionFor(f, ids_.map((id) => flow.pendingAssets(id)));

              return (
                <li key={f} className={cx("pmb-fix", !pf.on && "is-off")}>
                  <Checkbox label={label} hideLabel checked={pf.on} onChange={(v) => setFix(f, { on: v })} />
                  <span className="pmb-fix__icon">
                    <FixIcon id={f} />
                  </span>
                  <span className="pmb-fix__text">
                    <span className="pm-title-sm">{label}</span>
                    <span className="pm-caption">
                      {n} listing{n > 1 ? "s" : ""}
                      {f !== "aplus" && f !== "title" && f !== "video" && items !== n ? ` · ${items} ${fixes[f].short}` : ""} ·{" "}
                      <span className="pmb-ai-text">{lo === hi ? `+${hi}` : `+${lo} to +${hi}`} pts</span>
                    </span>
                  </span>
                  <span className="pmb-fix__cr">Free</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Rules: same boxed-row look as the listing chips above; the detail sits behind the info icon */}
        <section className="pmb-autoapp__sec">
          <p className="pm-overline pmb-autoapp__label">
            Auto-approve
            <Tooltip content="When it's on, listings that reach 71 or more are approved for you. Anything below 71 still waits for your review.">
              <button className="pmb-info" aria-label="How auto-approve works">
                <Info aria-hidden="true" />
              </button>
            </Tooltip>
          </p>
          <div className="pmb-autoapp">
            <span className="pm-title-sm">Results that reach High (71+)</span>
            <Switch label="Auto-approve results that reach High (71+)" checked={autoApprove} onChange={flow.setAutoApprove} />
          </div>
        </section>

      </div>
    </Drawer>
  );
}

/** "A", "A and B", "A, B and C" */
export function listOf(xs: string[]) {
  return xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
