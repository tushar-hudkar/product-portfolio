"use client";

import { useState, type ReactNode } from "react";
import { Pencil, RefreshCw, RotateCcw } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { EditPanel, ItemMenu, type MenuItem } from "./item-menu";
import { useToast } from "../core/components/toast";
import { bannedTitleWords, issuesFor } from "./rejections";
import { claimWords, editBullets, editCopy } from "./data";
import { useFlow } from "./store";
import { ListAIIcon } from "./parts";
import { revisionItem } from "./revisions";

type Field = "title" | "description";
export type CopyOrigin = "amazon" | "ai" | "pro" | "you";

const originText: Record<CopyOrigin, string> = {
  amazon: "From your Amazon listing",
  ai: "Written by ListAI in your brand's voice",
  pro: "Written by our copywriter with Pro touch",
  you: "Edited by you",
};

const aiChips: Record<Field, string[]> = {
  title: ["Shorter", "Add a missing keyword", "Lead with the product"],
  description: ["Shorter", "Warmer tone", "More on fabric"],
};

/** Words Amazon doesn't allow in titles (same check as the rejection flow). */
const bannedIn = (text: string) => bannedTitleWords.find((w) => (/^\w/.test(w) ? new RegExp(`\\b${w}\\b`, "i").test(text) : text.includes(w)));

/**
 * A copy field with actions that follow who wrote it, like images:
 * - Anyone can edit the words by hand: it's the seller's listing. Titles are checked for words Amazon bans.
 * - AI-written: Edit with ListAI (suggestions), Regenerate (free), Restore original.
 * - Pro touch: Request a change from our copywriter; AI doesn't rewrite expert copy.
 * Every change waits for review and publishes with the next batch.
 */
export function CopyField({
  id,
  field,
  label,
  text,
  origin,
  keywords,
  max,
  locked,
  meta,
  children,
}: {
  id: string;
  field: Field;
  label: string;
  /** The words as they are now (what an edit starts from). */
  text: string;
  origin: CopyOrigin;
  keywords: string[];
  max?: number;
  /** Pro touch, a batch run or a rejection is open: view only. */
  locked: boolean;
  meta?: ReactNode;
  children: ReactNode;
}) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const editNote = it.edits?.[field] && it.edits[field] !== "edited by you" ? it.edits[field].toLowerCase() : "";
  const banned = field === "title" ? bannedIn(draft) : undefined;
  const tooLong = max ? draft.length > max : false;
  const name = field === "title" ? "Title" : "Description";
  const aiMade = origin === "ai" || (origin === "you" && it.copy?.[field] !== undefined && flow.pendingAssets(id).text === 2 && !it.expert.includes("title"));

  const save = () => {
    flow.setCopy(id, field, draft.trim(), "edited by you");
    setEditing(false);
    notify({ tone: "success", message: `${name} saved. It waits for your review and goes live with your next publish.` });
  };
  const restore = () => {
    const prev = it.copy;
    flow.restoreCopy(id);
    notify({
      message: "Title and description are back to your Amazon wording.",
      action: {
        label: "Undo",
        onClick: () => {
          flow.restoreAsset(id, "title");
          if (prev?.title) flow.setCopy(id, "title", prev.title, "edited by you");
          if (prev?.description) flow.setCopy(id, "description", prev.description, "edited by you");
          if (prev?.bullets) flow.setBullets(id, prev.bullets, "edited by you");
        },
      },
    });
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
    ...(aiMade
      ? [
          {
            label: "Edit with ListAI",
            icon: <ListAIIcon />,
            meta: "Free",
            panel: (close: () => void) => (
              <EditPanel
                hint="Same facts, different wording. Free."
                chips={aiChips[field]}
                onApply={(c) => {
                  close();
                  const next = editCopy(text, c, keywords);
                  if (next === text) return notify({ message: c === "Add a missing keyword" ? "The title already covers every search keyword." : "Nothing to change there." });
                  flow.setCopy(id, field, next, c);
                  notify({ tone: "success", message: `${name} edited with ListAI: “${c}”. Free; it waits for your review.` });
                }}
              />
            ),
          },
          {
            label: "Regenerate",
            icon: <RefreshCw aria-hidden="true" />,
            meta: "Free",
            onSelect: () => {
              flow.regenAsset(id, "title");
              notify({ tone: "success", message: "New title and description written. Free; they wait for your review." });
            },
          },
        ]
      : []),
    ...(origin === "pro"
      ? [revisionItem(flow, notify, id, "title", label)]
      : []),
    ...(origin !== "amazon" && flow.pendingAssets(id).text === 2 ? [{ label: "Restore original", icon: <RotateCcw aria-hidden="true" />, onSelect: restore }] : []),
  ];

  return (
    <div className="pmb-field pmb-hoverzone">
      <div className="pmb-field__head">
        <span className="pm-title-sm">{label}</span>
        <span className="pmb-field__right">
          {!editing && <ItemMenu className="pmb-fieldtools pmb-reveal" label={label} info={`${originText[origin]}${editNote ? ` · edited: ${editNote}` : ""}`} items={locked ? [] : flow.revisionOf(id, "title").open ? items.filter((m) => m.label === "Revision in progress") : items} />}
          <span className="pm-caption">{editing && max ? `${draft.length}/${max}` : meta}</span>
        </span>
      </div>

      {editing ? (
        <form
          className="pmb-copyedit"
          onSubmit={(e) => {
            e.preventDefault();
            if (!banned && !tooLong && draft.trim()) save();
          }}
        >
          <label className="pm-sr-only" htmlFor={`copy-${field}`}>
            {label}
          </label>
          <textarea
            id={`copy-${field}`}
            className={cx("pm-input pmb-copyedit__ta", (banned || tooLong) && "is-invalid")}
            rows={field === "title" ? 3 : 5}
            value={draft}
            autoFocus
            aria-invalid={!!banned || tooLong}
            aria-describedby={banned || tooLong ? `copy-${field}-err` : undefined}
            onChange={(e) => setDraft(e.target.value)}
          />
          {(banned || tooLong) && (
            <p id={`copy-${field}-err`} className="pmb-copyedit__err pm-caption">
              {banned ? `Amazon doesn't allow “${banned}” in titles. Remove it to save.` : `Amazon allows up to ${max} characters.`}
            </p>
          )}
          <div className="pmb-copyedit__acts">
            <Button size="sm" variant="primary" type="submit" disabled={!!banned || tooLong || !draft.trim() || draft.trim() === text}>
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setDraft(text);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        children
      )}
    </div>
  );
}

const BULLET_MAX = 255;
const claimIn = (text: string) => claimWords.find((w) => text.toLowerCase().includes(w));

/**
 * Bullet points, with the same info icon and actions menu as the title and description.
 * Hand edits are checked per bullet: words Amazon bans block saving; claims that need proof
 * ("anti-bacterial", "organic"…) get a "check first" note but never block, because the seller
 * may have the lab report. Removing a flagged claim here also clears the pre-publish claim check.
 */
export function BulletsField({
  id,
  bullets,
  origin,
  keywords,
  locked,
  children,
}: {
  id: string;
  bullets: string[];
  origin: CopyOrigin;
  keywords: string[];
  locked: boolean;
  children: ReactNode;
}) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(bullets);
  const editNote = it.edits?.bullets && it.edits.bullets !== "edited by you" ? it.edits.bullets.toLowerCase() : "";
  const aiMade = origin === "ai" || (origin === "you" && flow.pendingAssets(id).text === 2 && !it.expert.includes("title"));
  const checks = draft.map((b) => ({ banned: bannedIn(b), long: b.length > BULLET_MAX, claim: claimIn(b) }));
  const blocked = checks.some((c) => c.banned || c.long) || draft.every((b) => !b.trim());
  const same = draft.map((b) => b.trim()).join("\n") === bullets.join("\n");

  const save = () => {
    const next = draft.map((b) => b.trim()).filter(Boolean);
    flow.setBullets(id, next, "edited by you");
    // The listing's open claim check: if the seller took the claim out, it's resolved.
    const claim = issuesFor(id).find((i) => i.risk && !it.resolved?.[i.id]);
    if (claim?.phrase && !next.some((b) => b.toLowerCase().includes(claim.phrase!.toLowerCase()))) flow.resolveIssue(id, claim.id, { how: "reword" });
    setEditing(false);
    notify({ tone: "success", message: "Bullet points saved. They wait for your review and go live with your next publish." });
  };
  const restore = () => {
    const prev = it.copy;
    flow.restoreCopy(id);
    notify({
      message: "Title, description and bullet points are back to your Amazon wording.",
      action: {
        label: "Undo",
        onClick: () => {
          flow.restoreAsset(id, "title");
          if (prev?.title) flow.setCopy(id, "title", prev.title, "edited by you");
          if (prev?.description) flow.setCopy(id, "description", prev.description, "edited by you");
          if (prev?.bullets) flow.setBullets(id, prev.bullets, "edited by you");
        },
      },
    });
  };

  const items: MenuItem[] = [
    {
      label: "Edit",
      icon: <Pencil aria-hidden="true" />,
      onSelect: () => {
        setDraft(bullets.length < 5 ? [...bullets, ...Array(5 - bullets.length).fill("")] : bullets);
        setEditing(true);
      },
    },
    ...(aiMade
      ? [
          {
            label: "Edit with ListAI",
            icon: <ListAIIcon />,
            meta: "Free",
            panel: (close: () => void) => (
              <EditPanel
                hint="Same facts, different wording. Free."
                chips={["Shorter", "Add a missing keyword"]}
                onApply={(c) => {
                  close();
                  const next = editBullets(bullets, c, keywords);
                  if (next.join() === bullets.join()) return notify({ message: c === "Add a missing keyword" ? "The bullet points already cover every search keyword." : "Nothing to change there." });
                  flow.setBullets(id, next, c);
                  notify({ tone: "success", message: `Bullet points edited with ListAI: “${c}”. Free; they wait for your review.` });
                }}
              />
            ),
          },
          {
            label: "Regenerate",
            icon: <RefreshCw aria-hidden="true" />,
            meta: "Free",
            onSelect: () => {
              flow.regenAsset(id, "title");
              notify({ tone: "success", message: "New title, description and bullet points written. Free; they wait for your review." });
            },
          },
        ]
      : []),
    ...(origin === "pro"
      ? [revisionItem(flow, notify, id, "title", "Bullet points")]
      : []),
    ...(origin !== "amazon" && flow.pendingAssets(id).text === 2 ? [{ label: "Restore original", icon: <RotateCcw aria-hidden="true" />, onSelect: restore }] : []),
  ];

  return (
    <div className="pmb-field pmb-hoverzone">
      <div className="pmb-field__head">
        <span className="pm-title-sm">Bullet points</span>
        <span className="pmb-field__right">
          {!editing && <ItemMenu className="pmb-fieldtools pmb-reveal" label="Bullet points" info={`${originText[origin]}${editNote ? ` · edited: ${editNote}` : ""}`} items={locked ? [] : flow.revisionOf(id, "title").open ? items.filter((m) => m.label === "Revision in progress") : items} />}
          <span className="pm-caption">{editing ? "Up to 5 · 255 characters each" : null}</span>
        </span>
      </div>

      {editing ? (
        <form
          className="pmb-copyedit"
          onSubmit={(e) => {
            e.preventDefault();
            if (!blocked) save();
          }}
        >
          <ol className="pmb-bulletedit">
            {draft.map((b, i) => (
              <li key={i}>
                <label className="pm-sr-only" htmlFor={`bullet-${i}`}>
                  Bullet point {i + 1}
                </label>
                <textarea
                  id={`bullet-${i}`}
                  className={cx("pm-input pmb-copyedit__ta", (checks[i].banned || checks[i].long) && "is-invalid")}
                  rows={2}
                  value={b}
                  autoFocus={i === 0}
                  placeholder={i >= bullets.length ? "Add a bullet point (optional)" : undefined}
                  aria-invalid={!!checks[i].banned || checks[i].long}
                  aria-describedby={checks[i].banned || checks[i].long || checks[i].claim ? `bullet-${i}-msg` : undefined}
                  onChange={(e) => setDraft((d) => d.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {(checks[i].banned || checks[i].long) && (
                  <p id={`bullet-${i}-msg`} className="pmb-copyedit__err pm-caption">
                    {checks[i].banned ? `Amazon doesn't allow “${checks[i].banned}”. Remove it to save.` : `Amazon allows up to ${BULLET_MAX} characters (${b.length} now).`}
                  </p>
                )}
                {!checks[i].banned && !checks[i].long && checks[i].claim && (
                  <p id={`bullet-${i}-msg`} className="pmb-copyedit__warn pm-caption">
                    Check first: Amazon treats “{checks[i].claim}” as a claim that needs proof, such as a lab test report. Keep it only if you have one.
                  </p>
                )}
              </li>
            ))}
          </ol>
          <div className="pmb-copyedit__acts">
            <Button size="sm" variant="primary" type="submit" disabled={blocked || same}>
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setDraft(bullets);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        children
      )}
    </div>
  );
}
