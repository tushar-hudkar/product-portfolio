"use client";

import { useState } from "react";
import { Clock, Wallet, Download, Gem } from "../core/components/icons";
import { Button } from "../core/components/ui";
import { Select } from "../core/components/controls";
import { Modal } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { CAP, extraKinds, extrasText, type ExtraKind } from "./data";
import { useFlow } from "./store";

/**
 * Extras: more assets from our team once a listing's parts are at the benchmark.
 * Quantity, not quality: revisions fix what was delivered (free); extras add more (credits).
 * They don't change the score (capped at the benchmark) and don't lock the listing.
 * They wait until the last Pro touch delivery is reviewed, so our team builds on the version you approve.
 */
export function ExtrasOrder({ id, onClose }: { id: string; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const gate = flow.extrasGate(id);
  const [items, setItems] = useState<Partial<Record<ExtraKind, number>>>({});
  const [note, setNote] = useState("");
  const total = extraKinds.reduce((t, k) => t + (items[k.id] ?? 0) * k.credits, 0);
  const credits = flow.shell.state.credits;
  const score = flow.pendingScore(id);

  if (gate === "open") {
    const o = flow.state.items[id].extras!.order!;
    return (
      <Modal open onClose={onClose} size="sm" title="Extras on the way" description={`${extrasText(o.items)} for ${p?.name}, ready by ${o.due}. One extras order at a time; you can order more once these arrive.`} footer={<Button onClick={onClose}>Close</Button>}>
        <p className="pm-caption">Your listing stays editable meanwhile.</p>
      </Modal>
    );
  }

  if (gate === "review") {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title="Review the last delivery first"
        description="Our team builds extras on the version you approve, so you don't pay for work on top of something you might change."
        footer={
          <>
            <Button onClick={onClose}>Not now</Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                flow.setReview(id);
                flow.setStage("review");
              }}
            >
              Review now
            </Button>
          </>
        }
      >
        <p className="pm-caption">{p?.name} has Pro touch work waiting for your review.</p>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={
        <span className="pm-inline-icon">
          Extras <span className="pm-pro">Pro</span>
        </span>
      }
      description={`More assets made by our team for ${p?.name}. Your score stays at ${score}${score >= CAP ? ", the benchmark" : ""}: extras are for ads, A/B tests and seasons.`}
      footer={
        <div className="pmb-extras__foot">
          <span className="pm-caption pm-inline-icon">
            <Wallet className="pmb-credit-ico" aria-hidden="true" /> <strong>{total}</strong> credits · of {credits.toFixed(0)}
          </span>
          <span className="pmb-grow" />
          {total > credits ? (
            <Button
              onClick={() => {
                const n = Math.ceil((total - credits) / 100) * 100;
                flow.shell.addCredits(n);
                notify({ tone: "success", message: `${n} credits added (simulated top-up).` });
              }}
            >
              Add {Math.ceil((total - credits) / 100) * 100} credits
            </Button>
          ) : (
            <Button
              className="is-pro-cta"
              icon={<Gem />}
              disabled={total === 0}
              onClick={() => {
                flow.orderExtras(id, items, total, note.trim());
                onClose();
                notify({ tone: "success", message: `Extras ordered: ${extrasText(items)}. Ready within 48 hours; your listing stays editable.` });
              }}
            >
              Order extras{total ? ` · ${total} credits` : ""}
            </Button>
          )}
        </div>
      }
    >
      <ul className="pmb-extras">
        {extraKinds.map((k) => (
          <li key={k.id} className="pmb-extras__row">
            <span className="pmb-extras__text">
              <span className="pm-title-sm">{k.label}</span>
              <span className="pm-caption">
                {k.hint} · {k.credits} credits each
              </span>
            </span>
            <Select
              size="sm"
              label={`${k.label}: how many`}
              hideLabel
              value={String(items[k.id] ?? 0)}
              options={Array.from({ length: k.max + 1 }, (_, i) => String(i))}
              onChange={(v) => setItems((s) => ({ ...s, [k.id]: Number(v) }))}
            />
          </li>
        ))}
      </ul>
      <label className="pmb-extras__notelabel pm-caption" htmlFor="pmb-extras-note">
        Notes for our team (optional)
      </label>
      <textarea id="pmb-extras-note" className="pm-input pmb-revpanel__note" rows={3} placeholder="e.g. a Diwali set, or a 15-second cut for Instagram" value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="pm-caption pmb-extras__fine">Ready within 48 hours. Cancel for a full refund until our team starts (about 1 hour).</p>
    </Modal>
  );
}

/** On the product page: an open extras order, and what's been delivered (files to use outside the listing). */
export function ExtrasStatus({ id }: { id: string }) {
  const flow = useFlow();
  const notify = useToast();
  const ex = flow.state.items[id]?.extras;
  if (!ex?.order && !ex?.delivered.length) return null;
  return (
    <div className="pmb-extras__status">
      {ex.order && (
        <p className="pm-caption pm-inline-icon">
          <Clock aria-hidden="true" /> Extras with our team: {extrasText(ex.order.items)} · ready by <strong>{ex.order.due}</strong>.{" "}
          <button
            className="pmb-link"
            onClick={() => {
              flow.cancelExtras(id, ex.order!.credits);
              notify({ message: `Extras cancelled. ${ex.order!.credits} credits refunded.` });
            }}
          >
            Cancel order
          </button>
        </p>
      )}
      {ex.delivered.map((d, i) => (
        <p key={i} className="pm-caption pm-inline-icon">
          <Gem aria-hidden="true" /> Extras delivered {d.at}: {extrasText(d.items)}.{" "}
          <button className="pmb-link pm-inline-icon" onClick={() => notify({ message: "Downloading extras (simulated)." })}>
            <Download aria-hidden="true" /> Download
          </button>
        </p>
      ))}
    </div>
  );
}
