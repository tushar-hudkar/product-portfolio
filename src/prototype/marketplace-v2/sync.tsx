"use client";

import { useEffect, useState } from "react";
import { Archive, Check, CircleCheck, GitCompareArrows, PackagePlus, PencilLine } from "lucide-react";
import { Button, cx } from "../marketplace/components/ui";
import { RadioRow, Spinner, Switch } from "../marketplace/components/controls";
import { Modal } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import type { Product } from "../marketplace/data/listing";
import { scoreOf, type Assets } from "./data";
import { assetsOf, useFlow, type NewListing } from "./store";
import { Lift, Thumb } from "./parts";

const newOnAmazon: Product[] = [
  { id: "sync1", name: "Faux Leather Biker Jacket · Tan", asin: "B0FLTAN118", date: "Nov 22, 2026", score: 20, highInventory: false, status: "idle" },
  { id: "sync2", name: "V-neck Fit & Flare Dress · Emerald", asin: "B0VFEMR204", date: "Nov 22, 2026", score: 25, highInventory: false, status: "idle" },
];

type Edit = { id: string; note: string; assets: Assets };

/** What changed on Seller Central since the last sync, and how Dresma will apply it. */
export function SyncModal({ onClose }: { onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [step, setStep] = useState(0);
  const checking = step < 3;
  const [keep, setKeep] = useState<"dresma" | "amazon">("dresma");

  useEffect(() => {
    if (!checking) return;
    const t = setTimeout(() => setStep((s) => s + 1), 650);
    return () => clearTimeout(t);
  }, [checking, step]);

  // Work out the changes once, when the modal opens.
  const [changes] = useState(() => {
    if (flow.state.syncs > 0) return null;
    const items = Object.values(flow.state.items).filter((i) => !i.archived && !i.draft && i.source === "amazon");
    // Prefer listings Dresma hasn't touched; once everything has been improved, any listing can be edited on Amazon.
    const fresh = items.filter((i) => i.status === "new");
    const untouched = fresh.length >= 4 ? fresh : items;
    // Distinct listings for each kind of change.
    const used = new Set<string>();
    const pick = (n: number) => {
      for (let k = 0; k < untouched.length; k++) {
        const it = untouched[(n + k) % untouched.length];
        if (!used.has(it.id)) {
          used.add(it.id);
          return it;
        }
      }
      return untouched[0];
    };
    const a = pick(5);
    const b = pick(10);
    const c = pick(14);
    const st = (id: string) => flow.startAssets(id);
    const edited: Edit[] = [
      st(a.id).angles < 3
        ? { id: a.id, note: "Angle photo added on Seller Central", assets: { ...st(a.id), angles: st(a.id).angles + 1 } }
        : { id: a.id, note: "Lifestyle photo added on Seller Central", assets: { ...st(a.id), lifestyle: st(a.id).lifestyle + 1 } },
      st(b.id).text === 2
        ? { id: b.id, note: "Title edited on Seller Central: search keywords removed", assets: { ...st(b.id), text: 1 } }
        : { id: b.id, note: "Main image replaced on Seller Central: background isn't pure white", assets: { ...st(b.id), loss: { ...st(b.id).loss, angle: { pts: 3, why: "Main image background isn't pure white" } } } },
      { id: c.id, note: "Lifestyle photo added on Seller Central", assets: { ...st(c.id), lifestyle: st(c.id).lifestyle + 1 } },
    ];
    const removed = [pick(29).id];
    const conflictItem = items.find((i) => ["review", "approved"].includes(i.status));
    const added: NewListing[] = newOnAmazon.map((p) => ({ p, source: "amazon" }));
    return { edited, removed, added, conflictId: conflictItem?.id };
  });

  const apply = () => {
    if (!changes) return onClose();
    flow.applySync({ edited: changes.edited, added: changes.added, removed: changes.removed, conflict: changes.conflictId ? { id: changes.conflictId, keep } : undefined });
    notify({ message: "Synced. Changed listings were re-scored." });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Sync with Seller Central"
      description="Bring in changes made on Amazon, so scores and recommendations stay accurate."
      footer={
        checking ? (
          <Button onClick={onClose}>Cancel</Button>
        ) : changes ? (
          <>
            <div className="pmb-grow pmb-sync__auto">
              <Switch label="Sync automatically every day" checked={flow.state.autoSync} onChange={flow.setAutoSync} />
              <span className="pm-caption">Sync automatically every day</span>
            </div>
            <Button onClick={onClose}>Not now</Button>
            <Button variant="primary" onClick={apply}>
              Apply changes
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        )
      }
    >
      {checking ? (
        <ol className="pmb-scan">
          {["Fetching listings from Seller Central", "Comparing with Dresma", "Re-scoring what changed"].map((s, i) => (
            <li key={s} className={cx(i < step && "is-done", i === step && "is-active")}>
              <span className="pmb-scan__dot">{i < step ? <Check aria-hidden="true" /> : i === step ? <Spinner size={12} /> : null}</span>
              {s}
            </li>
          ))}
        </ol>
      ) : !changes ? (
        <div className="pmb-blank is-flat">
          <CircleCheck className="pmb-ok" aria-hidden="true" />
          <p className="pm-title-sm">Everything is up to date</p>
          <p className="pm-caption">No changes on Seller Central since your last sync.</p>
        </div>
      ) : (
        <div className="pmb-sync">
          <section>
            <p className="pm-title-sm pm-inline-icon">
              <PencilLine aria-hidden="true" /> {changes.edited.length} listing{changes.edited.length === 1 ? "" : "s"} edited on Amazon
            </p>
            <ul className="pmb-sync__list">
              {changes.edited.map((e) => {
                const now = flow.liveScore(e.id);
                // The edit lands on the listing's original data; Dresma's published fixes still apply on top.
                const next = scoreOf(assetsOf({ ...flow.state, start: { ...flow.state.start, [e.id]: e.assets } }, e.id, false));
                return (
                  <li key={e.id}>
                    <Thumb size={32} name={flow.product(e.id).name} />
                    <span className="pmb-sync__name">
                      <span className="pm-title-sm pmb-ellipsis">{flow.product(e.id).name}</span>
                      <span className="pm-caption">{e.note}</span>
                    </span>
                    {next === now ? <span className="pm-caption">Score unchanged</span> : <Lift from={now} to={next} />}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <p className="pm-title-sm pm-inline-icon">
              <PackagePlus aria-hidden="true" /> {changes.added.length} new listing{changes.added.length === 1 ? "" : "s"}
            </p>
            <ul className="pmb-sync__list">
              {changes.added.map(({ p }) => (
                <li key={p.id}>
                  <Thumb size={32} name={p.name} />
                  <span className="pmb-sync__name">
                    <span className="pm-title-sm pmb-ellipsis">{p.name}</span>
                    <span className="pm-caption">Created on Seller Central · will be categorised and scored</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <p className="pm-title-sm pm-inline-icon">
              <Archive aria-hidden="true" /> {changes.removed.length} listing{changes.removed.length === 1 ? "" : "s"} closed on Amazon
            </p>
            <ul className="pmb-sync__list">
              {changes.removed.map((id) => (
                <li key={id}>
                  <Thumb size={32} name={flow.product(id).name} />
                  <span className="pmb-sync__name">
                    <span className="pm-title-sm pmb-ellipsis">{flow.product(id).name}</span>
                    <span className="pm-caption">Moves out of your catalogue and its score</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {changes.conflictId && (
            <section className="pmb-sync__conflict">
              <p className="pm-title-sm pm-inline-icon">
                <GitCompareArrows aria-hidden="true" /> 1 conflict
              </p>
              <p className="pm-caption">
                <strong>{flow.product(changes.conflictId).name}</strong> was edited on Seller Central while you have unpublished improvements for it in Dresma.
              </p>
              <div className="pmb-when" role="radiogroup" aria-label="Which version to keep">
                <RadioRow name="keep" checked={keep === "dresma"} onChange={() => setKeep("dresma")}>
                  <span className="pm-title-sm">Keep my Dresma improvements</span>
                  <span className="pm-caption">They replace Amazon&apos;s edit when you publish. Recommended: higher score.</span>
                </RadioRow>
                <RadioRow name="keep" checked={keep === "amazon"} onChange={() => setKeep("amazon")}>
                  <span className="pm-title-sm">Use Amazon&apos;s version</span>
                  <span className="pm-caption">Discards the unpublished improvements for this listing.</span>
                </RadioRow>
              </div>
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}
