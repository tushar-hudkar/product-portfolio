"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight, Check, CircleAlert, CircleCheck, FileUp, TriangleAlert, Undo2 } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Spinner } from "../core/components/controls";
import { useToast } from "../core/components/toast";
import { kitOf, titlesFor } from "./data";
import { CLAIM_BULLET, bannedTitleWords, checkComposition, issuesFor, titleWithIssues, type Issue, type Resolution } from "./rejections";
import { useFlow } from "./store";
import { DesktopNote, useIsMobile } from "./mobile";

/**
 * Attaching a lab test report picks a real file (PDF or image). Nothing is marked attached until one is chosen, and
 * the file's name is what the listing shows (2026-12-06). Before, one click said "attached" with no file at all.
 */
export function ReportFile({ onPick, render }: { onPick: (name: string) => void; render: (open: () => void) => ReactNode }) {
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  return (
    <>
      {render(() => input?.click())}
      <input
        ref={setInput}
        type="file"
        accept=".pdf,image/*"
        hidden
        className="pmb-reportfile"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f.name);
          e.target.value = "";
        }}
      />
    </>
  );
}

/** Scroll the flagged spot on the product page into view and pulse it briefly. */
export function showIssue(issueId: string) {
  const el = document.getElementById(`issue-${issueId}`);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  el.classList.remove("is-pulse");
  void el.offsetWidth;
  el.classList.add("is-pulse");
}

/**
 * Amazon rejected this listing: what's wrong, where, and the right fix for each problem.
 * The seller fixes every issue (AI suggests where it can, the seller decides), then resubmits.
 */
export function RejectionPanel({ id }: { id: string }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const p = flow.product(id);
  const issues = issuesFor(id);
  const resolved = it.resolved ?? {};
  const done = issues.filter((i) => resolved[i.id]).length;
  const [sending, setSending] = useState(false);

  const resubmit = () => {
    setSending(true);
    setTimeout(() => {
      flow.resubmit(id, p.name);
      setSending(false);
      notify({ tone: "success", message: `Amazon accepted ${p.name}. It's live.` });
    }, 1400);
  };

  return (
    <section className="pm-card pmb-reject" aria-labelledby="reject-t">
      <div className="pmb-reject__head">
        <span className="pmb-reject__icon" aria-hidden="true">
          <CircleAlert />
        </span>
        <div>
          <h2 id="reject-t" className="pm-title-md">
            Amazon rejected this listing
          </h2>
          <p className="pm-caption">
            {issues.length === 1 ? "Fix 1 issue" : `Fix ${issues.length} issues`}, then resubmit. Everything else on the listing stays as it is.
          </p>
        </div>
      </div>

      <ol className="pmb-reject__list">
        {issues.map((issue) => (
          <IssueRow key={issue.id} id={id} issue={issue} res={resolved[issue.id]} onChange={(r) => flow.resolveIssue(id, issue.id, r)} />
        ))}
      </ol>

      <div className="pmb-reject__foot">
        <span className="pm-caption" aria-live="polite">
          {done} of {issues.length} fixed
        </span>
        <Button variant="primary" disabled={done < issues.length} aria-busy={sending || undefined} icon={sending ? <Spinner size={14} /> : undefined} onClick={() => !sending && resubmit()}>
          {sending ? "Resubmitting…" : "Resubmit to Amazon"}
        </Button>
      </div>
    </section>
  );
}

function IssueRow({ id, issue, res, onChange }: { id: string; issue: Issue; res?: Resolution; onChange: (r: Resolution | null) => void }) {
  return (
    <li className={cx("pmb-issue", res && "is-fixed")}>
      <span className="pmb-issue__mark" aria-hidden="true">
        {res ? <CircleCheck /> : <span className="pmb-issue__dot" />}
      </span>
      <div className="pmb-issue__body">
        <p className="pm-overline">{issue.where}</p>
        <p className="pm-title-sm">{issue.problem}</p>
        {!res && <p className="pm-caption">{issue.why}</p>}
        {res ? <Fixed issue={issue} res={res} onUndo={() => onChange(null)} /> : <Fix id={id} issue={issue} onChange={onChange} />}
      </div>
      {!res && (
        <button className="pmb-link pmb-issue__show" onClick={() => showIssue(issue.id)}>
          Show me
        </button>
      )}
    </li>
  );
}

/** What the seller chose, with a way back. */
function Fixed({ issue, res, onUndo }: { issue: Issue; res: Resolution; onUndo: () => void }) {
  const text =
    res.how === "reword"
      ? "Claim removed. The bullet point now uses the new wording."
      : res.how === "proof"
        ? `Lab test report attached (${res.value}). Amazon checks it with the listing.`
        : res.how === "accept"
          ? `“${issue.phrase}” removed from the title.`
          : res.how === "edit"
            ? "Title updated with your wording."
            : `${issue.field}: ${res.value}`;
  return (
    <p className="pmb-issue__fixed">
      <span>{text}</span>
      <button className="pmb-link" onClick={onUndo}>
        <Undo2 aria-hidden="true" /> Undo
      </button>
    </p>
  );
}

/** The right fix for each kind of problem. */
function Fix({ id, issue, onChange }: { id: string; issue: Issue; onChange: (r: Resolution) => void }) {
  const flow = useFlow();
  const p = flow.product(id);
  const it = flow.state.items[id];
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  // On a phone, one-tap fixes (a suggestion AI already made) work; typing your own wording or facts is a desk job.
  const mobile = useIsMobile();

  if (issue.kind === "claim") {
    return (
      <div className="pmb-issue__fix">
        <Diff before={CLAIM_BULLET} flagged={issue.phrase} after={issue.reworded!} />
        <div className="pmb-issue__actions">
          <Button size="sm" onClick={() => onChange({ how: "reword" })}>
            Use this wording
          </Button>
          <ReportFile
            onPick={(name) => onChange({ how: "proof", value: name })}
            render={(open) => (
              <button className="pmb-link" onClick={open}>
                <FileUp aria-hidden="true" /> I have a lab test report
              </button>
            )}
          />
        </div>
      </div>
    );
  }

  if (issue.kind === "title") {
    const clean = titlesFor(p, it.index, 0, kitOf(flow.brandOf(id)).name).after;
    const now = titleWithIssues(id, clean);
    if (editing) {
      const save = () => {
        const bad = bannedTitleWords.find((w) => (/^\w/.test(w) ? new RegExp(`\\b${w}\\b`, "i").test(text) : text.includes(w)));
        if (!text.trim()) return setError("Add a title.");
        if (bad) return setError(`Amazon doesn't allow “${bad}” in titles.`);
        if (text.length > 200) return setError(`That's ${text.length} characters. Amazon allows up to 200.`);
        onChange({ how: "edit", value: text.trim() });
      };
      return (
        <div className="pmb-issue__fix">
          <label className="pmb-issue__label" htmlFor={`fix-${issue.id}`}>
            Your title
          </label>
          <textarea
            id={`fix-${issue.id}`}
            className={cx("pmb-issue__input", error && "is-error")}
            rows={3}
            value={text}
            aria-invalid={!!error}
            aria-describedby={error ? `err-${issue.id}` : undefined}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
          />
          {error && (
            <p id={`err-${issue.id}`} className="pmb-issue__error">
              {error}
            </p>
          )}
          <div className="pmb-issue__actions">
            <Button size="sm" onClick={save}>
              Save title
            </Button>
            <button className="pmb-link" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="pmb-issue__fix">
        <Diff before={now} flagged={issue.phrase} after={clean} />
        <div className="pmb-issue__actions">
          <Button size="sm" onClick={() => onChange({ how: "accept" })}>
            Remove &ldquo;{issue.phrase}&rdquo;
          </Button>
          {mobile ? (
            <span className="pm-caption">To write your own title, open this listing on your computer.</span>
          ) : (
            <button
              className="pmb-link"
              onClick={() => {
                setText(clean);
                setEditing(true);
              }}
            >
              Write it myself
            </button>
          )}
        </div>
      </div>
    );
  }

  // A fact only the seller knows: typed, so on a phone it's a desk job.
  if (mobile)
    return (
      <div className="pmb-issue__fix">
        <DesktopNote
          compact
          title={`Add the ${issue.field?.toLowerCase() ?? "missing detail"} on your computer`}
          text="Only you know this detail, and typing it needs a bigger screen. The other fixes on this listing work here."
        />
      </div>
    );
  const save = () => {
    const problem = checkComposition(text);
    if (problem) return setError(problem);
    onChange({ how: "value", value: text.trim() });
  };
  return (
    <div className="pmb-issue__fix">
      <label className="pmb-issue__label" htmlFor={`fix-${issue.id}`}>
        {issue.field}
      </label>
      <div className="pmb-issue__row">
        <input
          id={`fix-${issue.id}`}
          className={cx("pmb-issue__input", error && "is-error")}
          placeholder={issue.hint}
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `err-${issue.id}` : `hint-${issue.id}`}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
        />
        <Button size="sm" onClick={save}>
          Save
        </Button>
      </div>
      {error ? (
        <p id={`err-${issue.id}`} className="pmb-issue__error">
          {error}
        </p>
      ) : (
        <p id={`hint-${issue.id}`} className="pm-caption">
          Check the care label. Percentages must add up to 100.
        </p>
      )}
    </div>
  );
}

/** Before → after, with the flagged words struck through. */
export function Diff({ before, flagged, after }: { before: React.ReactNode; flagged?: string; after: string }) {
  const mark = (node: React.ReactNode) => {
    if (typeof node !== "string" || !flagged) return node;
    const i = node.indexOf(flagged);
    if (i < 0) return node;
    return (
      <>
        {node.slice(0, i)}
        <del className="pmb-flagdel">{flagged}</del>
        {node.slice(i + flagged.length)}
      </>
    );
  };
  return (
    <dl className="pmb-fixdiff">
      <div>
        <dt>Now</dt>
        <dd>{mark(before)}</dd>
      </div>
      <div className="is-after">
        <dt>
          <Check aria-hidden="true" /> Suggested
        </dt>
        <dd>{after}</dd>
      </div>
    </dl>
  );
}

/** Record the seller's choice on a costly claim; rewording also teaches Dresma to avoid the phrase. */
export function fixClaim(flow: ReturnType<typeof useFlow>, notify: ReturnType<typeof useToast>, id: string, r: Resolution | null) {
  const issue = issuesFor(id).find((i) => i.risk);
  if (!issue) return;
  flow.resolveIssue(id, issue.id, r);
  const brand = kitOf(flow.brandOf(id)).name;
  if (r?.how === "reword") notify({ tone: "success", message: `Wording updated. Dresma will avoid “${issue.phrase}” for ${brand} from now on.` });
}

/**
 * Before publishing: the one kind of problem worth stopping for, because a rejection would cost the seller
 * more than a delay. Shown only on listings that have it; publishing as is stays possible.
 */
export function ClaimCheck({ id, showName }: { id: string; showName?: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const issue = issuesFor(id).find((i) => i.risk);
  if (!issue) return null;
  const res = it.resolved?.[issue.id];
  const set = (r: Resolution | null) => fixClaim(flow, notify, id, r);
  const head = `pre-${id}`;

  if (res) {
    return (
      <section className="pmb-precheck is-done" aria-labelledby={head}>
        {showName && <p className="pm-overline">{flow.product(id).name}</p>}
        <p id={head} className="pm-sr-only">
          Claim checked
        </p>
        <Fixed issue={issue} res={res} onUndo={() => set(null)} />
      </section>
    );
  }
  return (
    <section className="pmb-precheck" aria-labelledby={head}>
      <div className="pmb-precheck__head">
        {showName && <p className="pm-overline">{flow.product(id).name}</p>}
        <p id={head} className="pm-title-sm pm-inline-icon">
          <TriangleAlert aria-hidden="true" /> Check this claim before you publish
        </p>
        <p className="pm-caption">{issue.risk} It&apos;s from your original listing.</p>
      </div>
      <Diff before={CLAIM_BULLET} flagged={issue.phrase} after={issue.reworded!} />
      <div className="pmb-issue__actions">
        <Button size="sm" onClick={() => set({ how: "reword" })}>
          Use safe wording
        </Button>
        <ReportFile
          onPick={(name) => set({ how: "proof", value: name })}
          render={(open) => (
            <button className="pmb-link" onClick={open}>
              <FileUp aria-hidden="true" /> I have a lab test report
            </button>
          )}
        />
      </div>
    </section>
  );
}

/** After resubmitting: confirmation, what Dresma learned, and the next rejected listing if there is one. */
export function ResubmittedNote({ id, onNext }: { id: string; onNext: (next: string) => void }) {
  const flow = useFlow();
  const it = flow.state.items[id];
  const issues = issuesFor(id);
  const next = Object.values(flow.state.items).find((x) => x.status === "error" && x.id !== id);
  const brand = kitOf(flow.brandOf(id)).name;
  const learned = issues
    .map((i) => {
      const r = it.resolved?.[i.id];
      if (i.kind === "claim" && r?.how === "reword") return `“${i.phrase}” is now on ${brand}'s list of words to avoid, so Dresma won't keep it again without proof.`;
      if (i.kind === "title") return "Dresma's title check now includes Amazon's rule on promotional words.";
      if (i.kind === "detail") return `${i.field} is saved for this product and asked for upfront on new dresses.`;
      return null;
    })
    .filter(Boolean);
  return (
    <div className="pmb-step is-ok pmb-editor__notice" role="status">
      <span className="pmb-step__icon" aria-hidden="true">
        <CircleCheck />
      </span>
      <span className="pmb-step__text">
        <span className="pm-title-sm">Amazon accepted the fix. This listing is live.</span>
        {learned.length > 0 && <span className="pm-caption">{learned.join(" ")}</span>}
      </span>
      {next && (
        <span className="pmb-step__act">
          <Button size="sm" iconAfter={<ArrowRight />} onClick={() => onNext(next.id)}>
            Next: {flow.product(next.id).name}
          </Button>
        </span>
      )}
    </div>
  );
}
