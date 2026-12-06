"use client";

import { useState } from "react";
import { Clock, MessageSquare } from "../core/components/icons";
import { Button } from "../core/components/ui";
import type { useToast } from "../core/components/toast";
import type { FixId } from "./data";
import type { useFlow } from "./store";
import type { MenuItem } from "./item-menu";

type Flow = ReturnType<typeof useFlow>;
/** "Product video" → "product video", but "A+ content" keeps its capital A. */
const inSentence = (what: string) => (/^[A-Z][a-z]/.test(what) ? what[0].toLowerCase() + what.slice(1) : what);
type Notify = ReturnType<typeof useToast>;

/**
 * Revisions for Pro touch work. Quality, not quantity: if something our team delivered isn't right,
 * the seller asks for a change. Free, 2 rounds per part, within 7 days of delivery. Only that part
 * pauses while our team works; the rest of the listing stays editable. Wanting more assets is a new order.
 */
export function revisionItem(flow: Flow, notify: Notify, id: string, f: FixId, what: string): MenuItem {
  const r = flow.revisionOf(id, f);
  if (r.reason === "in-progress")
    return { label: "Revision in progress", icon: <Clock aria-hidden="true" />, disabled: true, note: `Round ${r.open!.round} of ${r.max} · back by ${r.open!.due}` };
  if (r.reason === "used")
    return { label: "Request a change", icon: <MessageSquare aria-hidden="true" />, disabled: true, note: `Both free rounds used. For more, send it for Pro touch again.` };
  if (r.reason === "closed")
    return { label: "Request a change", icon: <MessageSquare aria-hidden="true" />, disabled: true, note: `Revisions closed 7 days after delivery. For more, send it for Pro touch again.` };
  return {
    label: "Request a change",
    icon: <MessageSquare aria-hidden="true" />,
    meta: `Free · ${r.left} of ${r.max} left`,
    panel: (close) => (
      <RevisionPanel
        what={what}
        round={r.round}
        max={r.max}
        endsLabel={r.endsLabel}
        onSend={(note) => {
          flow.requestRevision(id, f, note);
          close();
          notify({ tone: "success", message: `Change requested for the ${inSentence(what)} (round ${r.round} of ${r.max}). Our team sends it back within 24 hours.` });
        }}
      />
    ),
  };
}

function RevisionPanel({ what, round, max, endsLabel, onSend }: { what: string; round: number; max: number; endsLabel: string; onSend: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="pmb-revpanel"
      onSubmit={(e) => {
        e.preventDefault();
        if (note.trim()) onSend(note.trim());
      }}
    >
      <p className="pm-title-sm">Request a change · {what}</p>
      <p className="pm-caption">
        Round {round} of {max}, free, until {endsLabel}. Back within 24 hours. Only the {inSentence(what)} pauses; you can keep editing the rest.
      </p>
      <label className="pm-sr-only" htmlFor="pmb-rev-note">
        What should change?
      </label>
      <textarea id="pmb-rev-note" className="pm-input pmb-revpanel__note" rows={3} placeholder="What should change? e.g. warmer light, show the back pocket" value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
      <Button size="sm" className="is-pro-cta" type="submit" disabled={!note.trim()}>
        Send to our team
      </Button>
    </form>
  );
}
