"use client";

import { useState } from "react";
import { ArrowLeft, CircleCheck, Coins, Gem, Palette, Zap } from "lucide-react";
import { Button, cx } from "../marketplace/components/ui";
import { Checkbox, Switch } from "../marketplace/components/controls";
import { Drawer } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { fixOrder, kitOf, fixes, gainOf, parts, titlesFor, unitsOf, type FixId, type Tier } from "./data";
import { fixConfig, useFlow, type FixConfig } from "./store";
import { BrandField, FixIcon, Lift, ListAI, Thumb } from "./parts";

export type FixRequest = { ids: string[]; fix: FixId | "all"; title: string };

/**
 * Everything needed to start an AI run, in one side sheet: what, in which brand, and what it will achieve.
 * AI only, and free: human work is Pro touch, ordered separately, so "Fix with ListAI" always means AI.
 * Opened from a listing's quick view, it's a second step of that panel: Back returns to the listing.
 */
export function FixDrawer({
  request,
  onClose,
  onBack,
  onDone,
  onPro,
}: {
  request: FixRequest;
  onClose: () => void;
  /** Back to where it was opened from (the listing's quick view). */
  onBack?: { label: string; go: () => void };
  /** After starting the run; defaults to onClose. */
  onDone?: () => void;
  /** One listing: open its Pro touch order instead. */
  onPro?: () => void;
}) {
  const flow = useFlow();
  const notify = useToast();
  const { ids } = request;
  const { autoApprove } = flow.state;
  const [cfg, setCfg] = useState<FixConfig>(() => fixConfig(request.fix === "all" ? true : [request.fix]));
  const [showAll, setShowAll] = useState(false);

  const setFix = (f: FixId, patch: Partial<FixConfig[FixId]>) => setCfg((c) => ({ ...c, [f]: { ...c[f], ...patch } }));
  const per = ids.map((id) => ({ id, ...flow.planFor(id, cfg) }));
  const total = 0;
  const before = Math.round(ids.reduce((a, id) => a + flow.liveScore(id), 0) / ids.length);
  const after = Math.round(per.reduce((a, p) => a + p.after, 0) / ids.length);
  const reachHigh = per.filter((p) => p.after > 70).length;
  const proLeft = ids.filter((id) => flow.proIssues(id).length > 0).length;
  const nothing = per.every((p) => !p.ai.length && !p.designer.length);
  const visible = fixOrder.filter((f) => ids.some((id) => flow.openIssues(id).includes(f)));
  const kit = kitOf(flow.brandOf(ids[0]));
  const sample = flow.product(ids[0]);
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
      width={600}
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
              <Coins aria-hidden="true" /> Free, no credits used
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
          <ul className="pmb-plan__list">
            {(showAll ? ids : ids.slice(0, 4)).map((id) => {
              const p = flow.product(id);
              return (
                <li key={id}>
                  <Thumb size={32} name={p.name} />
                  <span className="pm-title-sm pmb-ellipsis">{p.name}</span>
                  <Lift from={flow.liveScore(id)} to={flow.planFor(id, cfg).after} />
                </li>
              );
            })}
          </ul>
          {ids.length > 4 && (
            <button className="pmb-link" onClick={() => setShowAll((s) => !s)}>
              {showAll ? "Show fewer" : `Show all ${ids.length}`}
            </button>
          )}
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

              return (
                <li key={f} className={cx("pmb-fix", !pf.on && "is-off")}>
                  <Checkbox label={fixes[f].action} hideLabel checked={pf.on} onChange={(v) => setFix(f, { on: v })} />
                  <span className="pmb-fix__icon">
                    <FixIcon id={f} />
                  </span>
                  <span className="pmb-fix__text">
                    <span className="pm-title-sm">{fixes[f].action}</span>
                    <span className="pm-caption">
                      {n} listing{n > 1 ? "s" : ""}
                      {f !== "aplus" && f !== "title" && f !== "video" && items !== n ? ` · ${items} ${fixes[f].short}` : ""} ·{" "}
                      <span className="pmb-ai-text">{lo === hi ? `+${hi}` : `+${lo}–${hi}`} pts</span>
                    </span>
                  </span>
                  <span className="pmb-fix__cr">Free</span>
                </li>
              );
            })}
          </ul>
          <p className="pm-caption">Points assume results meet the benchmark. ListAI output occasionally lands a couple of points short; you&apos;ll see why in review and can regenerate for free.</p>
          {proLeft > 0 && (
            <p className="pmb-fixd__pro pm-caption">
              <Gem aria-hidden="true" />
              <span>
                A product video and Premium A+ are made by our team with Pro touch, not ListAI
                {ids.length > 1 ? `. ${proLeft} of these listings could use them.` : "."}{" "}
                {onPro && ids.length === 1 && (
                  <button className="pmb-link" onClick={onPro}>
                    Send for Pro touch
                  </button>
                )}
              </span>
            </p>
          )}
        </section>

        {/* Brand */}
        <section>
          <p className="pm-overline pm-inline-icon">
            <Palette aria-hidden="true" /> Written and designed in each listing&apos;s brand
          </p>
          <BrandField ids={ids} variant="inline" />
          {sample && (
            <div className="pmb-voice" style={{ borderColor: kit.colors[1] }}>
              <p className="pm-caption">Sample title in {kit.name}&apos;s voice · {kit.tone.toLowerCase()}</p>
              <p className="pm-body">{titlesFor(sample, flow.state.items[ids[0]].index, 0, kit.name).after}</p>
            </div>
          )}
        </section>

        {/* Rules */}
        <section className="pmb-rule">
          <span>
            <span className="pm-title-sm">Auto-approve results that reach High (71+)</span>
            <span className="pm-caption">Off by default. Only listings below 71 would need your review.</span>
          </span>
          <Switch label="Auto-approve high scores" checked={autoApprove} onChange={flow.setAutoApprove} />
        </section>

      </div>
    </Drawer>
  );
}

/** "A", "A and B", "A, B and C" */
export function listOf(xs: string[]) {
  return xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
