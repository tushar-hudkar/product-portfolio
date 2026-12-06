"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Keyboard, Pencil, RefreshCw, Rocket, TriangleAlert, Undo2 } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Segmented, Spinner } from "../core/components/controls";
import { useToast } from "../core/components/toast";
import { CAP, coversKeyword, descriptionsFor, fixes, galleryOf, keywordsFor, kitOf, partLabel, partScore, parts, titlesFor } from "./data";
import { issuesFor, riskyOpen, titleWithIssues } from "./rejections";
import { ClaimCheck } from "./rejection";
import { useFlow } from "./store";
import { APlusPreview, aplusImages, FixIcon, ImageTile, Lift, StatusBadge, Thumb } from "./parts";
import { galleryItems, ImageViewer, type ViewerItem } from "./viewer";

type Tab = "review" | "approved" | "designer";

export function Review({ onPublish }: { onPublish: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const { items } = flow.state;
  const [tab, setTab] = useState<Tab>("review");
  const [busy, setBusy] = useState(false);

  const all = Object.values(items);
  const lists: Record<Tab, string[]> = {
    review: all.filter((i) => i.status === "review").map((i) => i.id),
    // Frozen by our team's work: listed once, under With Pro touch, not also under Approved (2026-12-06)
    approved: all.filter((i) => i.status === "approved" && flow.canPublish(i.id)).map((i) => i.id),
    designer: all.filter((i) => (i.designer.length && i.status !== "live") || (i.revising?.length ?? 0) > 0).map((i) => i.id),
  };
  // Approved but frozen by Pro touch: stays in the Approved tab, published after delivery (2026-12-06)
  const ready = lists.approved.filter((id) => flow.canPublish(id) && !flow.isScheduled(id));
  const held = all.filter((i) => i.status === "approved" && !flow.canPublish(i.id)).length;
  // Same count as the publish dialog: only what this publish sends moves; the rest stays at its Amazon score
  const pool = all.filter((i) => !i.archived && (!i.draft || ready.includes(i.id)));
  // Listings Amazon is known to reject count at their Amazon score, as in the publish dialog. A costly claim isn't
  // counted against it yet: the dialog asks about it first, and most sellers fix it there (2026-12-06)
  const goes = (i: (typeof all)[number]) => ready.includes(i.id) && (i.resubmitted || issuesFor(i.id).every((x) => i.resolved?.[x.id] || x.risk));
  const after = pool.length ? Math.round(pool.reduce((t, i) => t + (goes(i) ? flow.pendingScore(i.id) : flow.liveScore(i.id)), 0) / pool.length) : flow.score;
  const queue = lists[tab];
  const current = queue.includes(flow.state.reviewId ?? "") ? flow.state.reviewId! : queue[0] ?? null;
  const pos = current ? queue.indexOf(current) : -1;
  const highInQueue = lists.review.filter((id) => flow.pendingScore(id) > 70);

  const move = useCallback(
    (d: number) => {
      if (!queue.length) return;
      flow.setReview(queue[Math.min(queue.length - 1, Math.max(0, pos + d))]);
    },
    [queue, pos, flow],
  );

  const approve = useCallback(() => {
    if (!current || tab !== "review") return;
    const next = queue[pos + 1] ?? queue[pos - 1] ?? null;
    flow.approve([current]);
    flow.setReview(next);
  }, [current, tab, queue, pos, flow]);

  const regenerate = useCallback(() => {
    if (!current || busy || tab === "designer") return;
    setBusy(true);
    setTimeout(() => {
      flow.regenerate(current);
      setBusy(false);
    }, 1100);
  }, [current, busy, tab, flow]);

  // Keyboard-first review: A approve, R regenerate, E edit, J/K or arrows to move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if ((t instanceof Element && t.closest("input, textarea, select, [role=dialog]")) || e.metaKey || e.ctrlKey || e.altKey) return;
      // Any open dialog (e.g. the large image viewer) owns the keys, wherever focus is
      if (document.querySelector("[role=dialog][aria-modal=true]")) return;
      const k = e.key.toLowerCase();
      if (k === "a") approve();
      else if (k === "r") regenerate();
      else if (k === "e" && current) flow.openEditor(current);
      else if (k === "j" || k === "arrowdown") move(1);
      else if (k === "k" || k === "arrowup") move(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [approve, regenerate, move, current, flow]);

  const totalOpen = lists.review.length + lists.approved.length + lists.designer.length;
  if (!totalOpen) {
    return (
      <section className="pm-card pmb-blank">
        <span className="pmb-blank__icon">
          <Check aria-hidden="true" />
        </span>
        <h2 className="pm-title-md">Nothing to review</h2>
        <p className="pm-body pmb-muted">ListAI results land here so you can compare before and after, then approve.</p>
        <div className="pmb-blank__actions">
          <Button variant="primary" onClick={() => flow.setStage("catalogue")}>
            Back to Amazon Listing
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="pmb-page pmb-review">
      <div className="pmb-review__top">
        <button className="pmb-back" onClick={() => flow.setStage("catalogue")}>
          <ArrowLeft aria-hidden="true" /> Amazon Listing
        </button>
        <div>
          <h1 className="pm-title-lg">Review before you publish</h1>
          <p className="pm-caption">Compare each listing before and after. Only what you approve goes to Amazon.</p>
        </div>
      </div>
      <div className="pmb-review__bar">
        <Segmented<Tab>
          label="Queue"
          value={tab}
          onChange={setTab}
          options={[
            { value: "review", label: `To review · ${lists.review.length}` },
            { value: "approved", label: `Approved · ${lists.approved.length}` },
            { value: "designer", label: `With Pro touch · ${lists.designer.length}` },
          ]}
        />
        <span className="pmb-grow" />
        {current && (
          <span className="pm-caption pmb-keys pm-hide-sm">
            {/* Only the keys that work in this tab: approve is for To review, regenerate not while our team has it (2026-12-06) */}
            <Keyboard aria-hidden="true" /> {tab === "review" && <><kbd>A</kbd> approve </>}
            {tab !== "designer" && <><kbd>R</kbd> regenerate </>}
            <kbd>E</kbd> {tab === "designer" ? "view" : "edit"} <kbd>J</kbd>/<kbd>K</kbd> move
          </span>
        )}
        {tab === "review" && highInQueue.length > 0 && highInQueue.length < lists.review.length && (
          <Button size="sm" onClick={() => { flow.approve(highInQueue); notify({ tone: "success", message: `${highInQueue.length} high-scoring listings approved.` }); }}>
            Approve {highInQueue.length} scoring 71+
          </Button>
        )}
        {tab === "review" && lists.review.length > 0 && (
          <Button size="sm" onClick={() => { const n = lists.review.length; flow.approve(lists.review); notify({ tone: "success", message: `${n} listing${n > 1 ? "s" : ""} approved.` }); }}>
            Approve all {lists.review.length}
          </Button>
        )}
      </div>

      <div className="pmb-review__split">
        <ul className="pmb-queue" aria-label="Review queue">
          {queue.map((id) => {
            const p = flow.product(id);
            return (
              <li key={id}>
                <button className={cx("pmb-queue__item", id === current && "is-active")} aria-current={id === current} onClick={() => flow.setReview(id)}>
                  <Thumb size={36} name={p.name} />
                  <span className="pmb-queue__text">
                    <span className="pm-title-sm pmb-ellipsis">{p.name}</span>
                    <Lift from={flow.liveScore(id)} to={flow.pendingScore(id)} />
                    {riskyOpen(id, items[id].resolved).length > 0 && (
                      <span className="pmb-qflag">
                        <TriangleAlert aria-hidden="true" /> Check 1 claim
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
          {queue.length === 0 && (
            <li className="pmb-queue__empty pm-caption">
              {tab === "review" ? "All caught up." : tab === "approved" ? "Nothing approved yet." : "Nothing with Pro touch."}
            </li>
          )}
        </ul>

        {current ? (
          <Detail
            id={current}
            tab={tab}
            busy={busy}
            pos={pos}
            count={queue.length}
            onMove={move}
            onApprove={approve}
            onRegenerate={regenerate}
          />
        ) : (
          <section className="pm-card pmb-blank pmb-review__done">
            <span className="pmb-blank__icon">
              <Check aria-hidden="true" />
            </span>
            <h2 className="pm-title-md">Queue cleared</h2>
            <p className="pm-caption">{ready.length ? "Publish what you approved from the bar below." : "Nothing left to review here."}</p>
          </section>
        )}
      </div>

      {ready.length > 0 && (
        <div className="pmb-pubbar" role="region" aria-label="Publish">
          <span className="pmb-pubbar__text">
            <strong>{ready.length}</strong> ready to publish
            {held > 0 && <span className="pm-caption"> · {held} with Pro touch publish{held === 1 ? "es" : ""} after delivery</span>}
            <span className="pm-caption"> · Catalogue score <span className="pmb-ai-text">→ {after}</span> after publishing</span>
          </span>
          <span className="pmb-grow" />
          <Button variant="primary" icon={<Rocket />} onClick={onPublish}>
            Publish {ready.length} to Amazon
          </Button>
        </div>
      )}
    </div>
  );
}

function Detail({
  id,
  tab,
  busy,
  pos,
  count,
  onMove,
  onApprove,
  onRegenerate,
}: {
  id: string;
  tab: Tab;
  busy: boolean;
  pos: number;
  count: number;
  onMove: (d: number) => void;
  onApprove: () => void;
  onRegenerate: () => void;
}) {
  const flow = useFlow();
  const [viewer, setViewer] = useState<{ items: ViewerItem[]; at: number; title: string; accent?: boolean } | null>(null);
  const p = flow.product(id);
  const it = flow.state.items[id];
  const raw = titlesFor(p, it.index, 0, kitOf(flow.brandOf(id)).name);
  const t = { before: titleWithIssues(p.id, raw.before, it.resolved), after: titleWithIssues(p.id, raw.after, it.resolved) };
  const d = descriptionsFor(p);
  const titleFixed = it.fixed.includes("title");
  const was = flow.liveAssets(id);
  const now = flow.pendingAssets(id);
  const before = galleryOf(was, was, it.index, it.lv, p.name);
  const after = galleryOf(now, was, it.index, it.variant, p.name, it.regen);
  const added = after.filter((g) => g.generated).length;
  // The viewer's title says which set it is (same words as the column headings), so the image names stay short
  const afterTitle = `After${added ? ` · ${added} new` : ""}`;
  const beforeItems = galleryItems(before);
  const afterItems = galleryItems(after);
  const kws = keywordsFor(p);
  const changed = parts.filter((x) => partScore(was, x.id) !== partScore(now, x.id) || now.loss[x.id]);
  const short = [...new Set(it.fixed)].filter((f) => now.loss[f]);

  return (
    <section className="pm-card pmb-detail" aria-label={`Review ${p.name}`}>
      <header className="pmb-detail__head">
        <div className="pmb-detail__title">
          <p className="pm-caption">
            {pos + 1} of {count} · ASIN <span className="pmb-id">{p.asin}</span>
          </p>
          <h2 className="pm-title-md">{p.name}</h2>
          <div className="pmb-detail__meta">
            <Lift from={flow.liveScore(id)} to={flow.pendingScore(id)} />
            <StatusBadge status={it.status === "approved" && !flow.canPublish(it.id) ? "designer" : it.status} scheduled={flow.isScheduled(it.id)} />
            {[...new Set(it.fixed)].map((f) => (
              <span key={f} className="pmb-tag">
                <FixIcon id={f} /> {fixes[f].action}
              </span>
            ))}
          </div>
        </div>
        <div className="pmb-detail__nav">
          <button className="pm-icon-btn" aria-label="Previous listing" disabled={pos <= 0} onClick={() => onMove(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button className="pm-icon-btn" aria-label="Next listing" disabled={pos >= count - 1} onClick={() => onMove(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </header>

      {it.designer.length > 0 && (
        <p className="pmb-note">
          <Clock aria-hidden="true" /> {it.designer.map((f) => fixes[f].action).join(", ")} with Pro touch. Our team delivers within 48 hours for your review.
        </p>
      )}
      {(it.revising ?? []).map((r) => (
        <p key={r.f} className="pmb-note">
          <Clock aria-hidden="true" /> Revision requested · {partLabel(r.f)} (round {r.round} of 2): “{r.note}”. Back by {r.due} for your review.
        </p>
      ))}

      <ClaimCheck id={id} />

      <div className={cx("pmb-compare", busy && "is-busy")}>
        <div className="pmb-compare__col">
          <p className="pm-overline">Before</p>
          {/* Every image opens the large viewer, so quality can be judged before publishing */}
          <div className="pmb-gallery">
            {beforeItems.map((x, i) => (
              <button key={x.img.key} type="button" className="pmb-gallery__open" aria-label={`View Before · ${x.label} larger`} onClick={() => setViewer({ items: beforeItems, at: i, title: "Before" })}>
                <ImageTile img={x.img} />
              </button>
            ))}
          </div>
        </div>
        <div className="pmb-compare__col">
          <p className="pm-overline pmb-ai-text">{afterTitle}</p>
          <div className="pmb-gallery">
            {afterItems.map((x, i) => (
              <button key={`${x.img.key}-${it.variant}`} type="button" className="pmb-gallery__open" aria-label={`View After · ${x.label} larger`} onClick={() => setViewer({ items: afterItems, at: i, title: afterTitle, accent: true })}>
                <ImageTile img={x.img} />
              </button>
            ))}
          </div>
        </div>
        {busy && (
          <div className="pmb-compare__busy">
            <Spinner size={20} /> Generating new variations…
          </div>
        )}
      </div>

      {changed.length > 0 && (
        <div className="pmb-diff">
          <p className="pm-overline">Score change · out of {CAP}</p>
          <ul className="pmb-scorechg">
            {changed.map((x) => (
              <li key={x.id} className={cx(now.loss[x.id] && "is-short")}>
                <FixIcon id={x.id} />
                <span className="pm-body">{x.label}</span>
                <span className="pmb-scorechg__pts">
                  {partScore(was, x.id)} → <strong>{partScore(now, x.id)}</strong>/{x.max}
                </span>
              </li>
            ))}
          </ul>
          {short.map((f) => (
            <p key={f} className="pmb-short">
              <span>
                <strong>{fixes[f].action}</strong> landed {now.loss[f]!.pts} points under the benchmark: {now.loss[f]!.why.toLowerCase()}.
              </span>
              <Button size="sm" className="is-ai" icon={<RefreshCw />} disabled={busy} onClick={onRegenerate}>
                Regenerate
              </Button>
            </p>
          ))}
        </div>
      )}

      {titleFixed && (
        <div className="pmb-diff">
          <p className="pm-overline">Title</p>
          <p className="pmb-diff__old">
            <span className="pm-sr-only">Old title: </span>
            {t.before}
          </p>
          <p className="pmb-diff__new">
            <span className="pm-sr-only">New title: </span>
            {highlight(t.after, kws)}
          </p>
          <p className="pm-caption">
            Covers {kws.filter((k) => coversKeyword(t.after, k)).length} of {kws.length} top search keywords · {t.after.length}/200 characters
          </p>
        </div>
      )}

      {titleFixed && (
        <div className="pmb-diff">
          <p className="pm-overline">Description</p>
          <p className="pmb-diff__old">{d.before}</p>
          <p className="pmb-diff__new">{d.after}</p>
        </div>
      )}

      {it.fixed.includes("aplus") && (
        <div className="pmb-aplus">
          <p className="pm-overline">A+ content</p>
          <APlusPreview
            name={p.name}
            brand={kitOf(flow.brandOf(it.id)).name}
            variant={it.index + it.variant}
            onOpen={(i) => setViewer({ items: aplusImages(p.name).map((x) => ({ img: x.img, label: x.t })), at: i, title: "A+ content" })}
          />
        </div>
      )}

      {viewer && <ImageViewer items={viewer.items} start={viewer.at} title={viewer.title} accent={viewer.accent} onClose={() => setViewer(null)} />}

      {tab !== "designer" && (
        <footer className="pmb-detail__actions">
          {/* Editing is a desk job; on a phone the review is approve or regenerate. */}
          <Button icon={<Pencil />} className="pmb-hide-phone" onClick={() => flow.openEditor(id)}>
            Edit
          </Button>
          <Button className="is-ai" icon={<RefreshCw />} disabled={busy} onClick={onRegenerate}>
            Regenerate
          </Button>
          <span className="pmb-grow" />
          {it.status === "approved" ? (
            <Button icon={<Undo2 />} onClick={() => flow.unapprove(id)}>
              Move back to review
            </Button>
          ) : (
            <Button variant="primary" icon={<Check />} onClick={onApprove}>
              Approve
            </Button>
          )}
        </footer>
      )}
    </section>
  );
}

/** Highlight search keywords inside a title. */
export function highlight(text: string, kws: string[]) {
  const re = new RegExp(`(${kws.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).map((part, i) =>
    kws.some((k) => k.toLowerCase() === part.toLowerCase()) ? (
      <mark key={i} className="pmb-kw">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
