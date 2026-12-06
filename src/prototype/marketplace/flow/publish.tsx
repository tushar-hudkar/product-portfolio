"use client";

import { useState } from "react";
import { CalendarClock, CircleCheck, FileUp, ImagePlus, LayoutTemplate, PackagePlus, Rocket, TriangleAlert, Type, Video } from "../core/components/icons";
import { Button } from "../core/components/ui";
import { RadioRow } from "../core/components/controls";
import { Modal } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { useFlow } from "./store";
import { Lift, MarketMark } from "./parts";
import { Diff, fixClaim, ReportFile } from "./rejection";
import { CLAIM_BULLET, issuesFor, riskyOpen } from "./rejections";

/** Last check before anything touches Amazon: what changes, when, and how to undo it. */
export function PublishModal({ onClose }: { onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [when, setWhen] = useState<"now" | "tonight">("now");
  // Listings already scheduled for tonight aren't in this publish (they go from their own banner)
  // Frozen by Pro touch: not in this publish; it goes live with our team's work after delivery (2026-12-06)
  const approved = Object.values(flow.state.items).filter((i) => flow.canPublish(i.id) && !flow.isScheduled(i.id));
  const ids = approved.map((i) => i.id);
  // Listings with a costly claim still open when the modal opened; they stay listed (as fixed) once the seller acts.
  const [checks] = useState(() => approved.filter((i) => riskyOpen(i.id, i.resolved).length > 0).map((i) => i.id));
  // A costly claim gets its own step first, so the publish step stays about publishing.
  const [checking, setChecking] = useState<number | null>(checks.length ? 0 : null);
  const [kept, setKept] = useState<string[]>([]);
  const advance = (i: number) => setChecking(i + 1 < checks.length ? i + 1 : null);

  if (!approved.length) {
    return (
      <Modal open onClose={onClose} title="Nothing to publish" size="sm" footer={<Button onClick={onClose}>Close</Button>}>
        <p className="pm-body pmb-muted">Approve listings in review first. Only approved changes are published.</p>
      </Modal>
    );
  }

  const created = approved.filter((i) => i.draft).length;
  // The score after publishing counts only what this publish sends: approved listings at their new score, everything
  // else as it is on Amazon now. flow.projected assumed every pending change went live, so it over-promised when some
  // improved listings were still in review (30 → 75 shown, 66 real). Drafts join the average once published. (2026-12-05)
  const afterIds = Object.values(flow.state.items).filter((i) => !i.archived && (!i.draft || ids.includes(i.id)));
  // Listings Dresma already knows Amazon will reject (a new rule it can't fix alone, or a kept claim): said up front, and
  // left out of the promise, which counts them at their Amazon score until they're fixed. Before, 74 was promised and
  // 72 landed (2026-12-06).
  const doomed = approved.filter((i) => !i.resubmitted && issuesFor(i.id).some((x) => !i.resolved?.[x.id])).map((i) => i.id);
  const scoreWith = (goes: (id: string) => boolean) =>
    afterIds.length ? Math.round(afterIds.reduce((a, i) => a + (goes(i.id) ? flow.pendingScore(i.id) : flow.liveScore(i.id)), 0) / afterIds.length) : flow.score;
  const afterScore = scoreWith((id) => ids.includes(id) && !doomed.includes(id));
  const fixedScore = scoreWith((id) => ids.includes(id));
  // The claim step already has its own line ("keeps its claim"); these are the rest
  const warned = doomed.filter((id) => !checks.includes(id));
  const imagesAdded = approved.reduce((a, i) => {
    const before = flow.liveAssets(i.id);
    const after = flow.pendingAssets(i.id);
    return a + Math.max(0, Math.min(3, after.angles) - Math.min(3, before.angles)) + Math.max(0, Math.min(2, after.lifestyle) - Math.min(2, before.lifestyle)) + (after.infographic && !before.infographic ? 1 : 0);
  }, 0);
  const count = (f: string) => approved.filter((i) => i.fixed.includes(f as never)).length;
  const changes = [
    // Singular for 1 ("1 new listing on Amazon", not "1 new listings") (2026-12-06)
    { icon: <PackagePlus aria-hidden="true" />, n: created, t: created === 1 ? "new listing on Amazon" : "new listings on Amazon" },
    { icon: <ImagePlus aria-hidden="true" />, n: imagesAdded, t: imagesAdded === 1 ? "image added" : "images added" },
    { icon: <Type aria-hidden="true" />, n: count("title"), t: count("title") === 1 ? "title & description" : "titles & descriptions" },
    { icon: <Video aria-hidden="true" />, n: count("video"), t: count("video") === 1 ? "product video" : "product videos" },
    { icon: <LayoutTemplate aria-hidden="true" />, n: count("aplus"), t: count("aplus") === 1 ? "A+ module" : "A+ modules" },
  ].filter((c) => c.n > 0);

  if (checking !== null) {
    const id = checks[checking];
    const issue = riskyOpen(id, flow.state.items[id].resolved)[0] ?? riskyOpen(id)[0];
    const choose = (how: "reword" | "proof", file?: string) => {
      fixClaim(flow, notify, id, how === "reword" ? { how } : { how, value: file! });
      setKept((k) => k.filter((x) => x !== id));
      advance(checking);
    };
    return (
      <Modal
        open
        onClose={onClose}
        size="md"
        className="pmb-claimmodal pmb-pubmodal"
        title={checks.length > 1 ? `Check claim ${checking + 1} of ${checks.length} before you publish` : "Check 1 claim before you publish"}
        description={flow.product(id).name}
        footer={
          <>
            <button
              className="pmb-link pmb-keepclaim"
              onClick={() => {
                setKept((k) => [...new Set([...k, id])]);
                advance(checking);
              }}
            >
              Keep claim
            </button>
            <ReportFile
              onPick={(name) => choose("proof", name)}
              render={(open) => (
                <Button icon={<FileUp />} onClick={open}>
                  Attach lab report
                </Button>
              )}
            />
            <Button variant="primary" onClick={() => choose("reword")}>
              Use safe wording
            </Button>
          </>
        }
      >
        <div className="pmb-claimstep">
          <p className="pm-body">
            <TriangleAlert className="pmb-warn-icon" aria-hidden="true" /> {issue.risk!.replace(" that needs a lab test report", "")}
          </p>
          <Diff before={CLAIM_BULLET} flagged={issue.phrase} after={issue.reworded!} />
          <p className="pm-caption">This claim is from your original listing.</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      className="pmb-pubmodal"
      title={`Publish ${approved.length} listing${approved.length > 1 ? "s" : ""} to Amazon`}
      description={
        <span className="pm-inline-icon">
          <MarketMark /> preeti@maayka.co.in · Amazon.in
        </span>
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon={when === "now" ? <Rocket /> : <CalendarClock />}
            onClick={() => {
              // Tonight: the listings wait as "Scheduled · 2:00 AM" (nothing changes on Amazon); "Simulate 2:00 AM" on
              // Amazon Listing publishes them. Before, it published straight away with a note. (2026-12-06)
              if (when === "tonight") {
                flow.schedulePublish(ids);
                notify({ tone: "success", message: `${ids.length} listing${ids.length > 1 ? "s" : ""} scheduled for 2:00 AM tonight. Nothing changes on Amazon until then.` });
              } else flow.startPublish(ids);
              flow.setStage("catalogue");
              onClose();
            }}
          >
            {when === "now" ? "Publish now" : "Schedule for 2:00 AM"}
          </Button>
        </>
      }
    >
      <div className="pmb-pubm">
        <div className="pmb-pubm__score">
          <span className="pm-caption">Catalogue score after publishing</span>
          <Lift from={flow.score} to={afterScore} />
        </div>
        <ul className="pmb-changes">
          {changes.map((c) => (
            <li key={c.t}>
              {c.icon}
              <strong>{c.n}</strong> {c.t}
            </li>
          ))}
        </ul>
        {checks.map((id, i) => {
          const res = flow.state.items[id].resolved?.[riskyOpen(id)[0]?.id ?? ""];
          const name = flow.product(id).name;
          if (!res && !kept.includes(id)) return null;
          return (
            <p key={id} className={res ? "pmb-claimline is-ok" : "pmb-claimline"}>
              {res ? <CircleCheck aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
              <span>
                {res ? (res.how === "reword" ? `Claim removed from ${name}` : `Lab test report attached for ${name} (${res.value})`) : `${name} keeps its claim. Amazon may reject it.`}
              </span>
              <button
                className="pmb-link"
                onClick={() => {
                  if (res) fixClaim(flow, notify, id, null);
                  setChecking(i);
                }}
              >
                {res ? "Change" : "Review"}
              </button>
            </p>
          );
        })}
        {warned.length > 0 && (
          <div className="pmb-claimline pmb-doomed" role="note">
            <TriangleAlert aria-hidden="true" />
            <span>
              {warned.length === 1 ? "1 listing is likely to be rejected" : `${warned.length} listings are likely to be rejected`} by Amazon&apos;s new rules:{" "}
              {warned.map((id, i) => (
                <span key={id}>
                  {i > 0 && "; "}
                  <strong>{flow.product(id).name}</strong> ({issuesFor(id).find((x) => !flow.state.items[id].resolved?.[x.id])!.problem.replace(/\.$/, "")})
                </span>
              ))}
              . The rest go live. You can fix {warned.length === 1 ? "it" : "them"} in a minute when Amazon replies
              {fixedScore > afterScore ? `, which takes the score to ${fixedScore}` : ""}.
            </span>
          </div>
        )}
        <div className="pmb-when" role="radiogroup" aria-label="When to publish">
          <RadioRow name="when" checked={when === "now"} onChange={() => setWhen("now")}>
            <span className="pm-title-sm">Publish now</span>
            <span className="pm-caption">Amazon usually shows changes within 15 minutes.</span>
          </RadioRow>
          <RadioRow name="when" checked={when === "tonight"} onChange={() => setWhen("tonight")}>
            <span className="pm-title-sm pm-inline-icon">
              <CalendarClock aria-hidden="true" /> Tonight, 2:00 AM
            </span>
            <span className="pm-caption">Off-peak, so listings don&apos;t reindex during selling hours.</span>
          </RadioRow>
        </div>
        <p className="pm-caption">Your current versions are saved. You can roll back any listing for 30 days.</p>
      </div>
    </Modal>
  );
}
