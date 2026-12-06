"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CalendarClock,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Gauge,
  Info,
  MousePointerClick,
  FileSpreadsheet,
  ImageUp,
  KeyRound,
  LineChart,
  Minus,
  Lock,
  PackageSearch,
  Search,
  Plus,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  Store,
  TrendingUp,
  TriangleAlert,
  X,
} from "../core/components/icons";
import { Button, Progress, cx } from "../core/components/ui";
import { Checkbox, Spinner } from "../core/components/controls";
import { Modal, Popover } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { useFlow } from "./store";
import { Catalogue, playScoreReveal } from "./catalogue";
import { Review } from "./review";
import { Editor } from "./editor";
import { PublishModal } from "./publish";
import { ImportMoreModal, UploadPhotosModal, BulkUploadModal } from "./add-listings";
import { SyncModal } from "./sync";
import { Lift, ListAI, ListAIIcon, MarketMark, SimButton, Thumb } from "./parts";
import { catalog as maayka, catalogProducts, DRAFTS } from "./catalog";
import { issuesFor } from "./rejections";

type Dialog = null | "import" | "upload" | "csv" | "sync" | "publish";

export function Workspace() {
  const flow = useFlow();
  const { catalog } = flow.shell.state;
  const { stage } = flow.state;
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  if (catalog === "importing") return <Importing />;
  if (catalog !== "ready") return <Connect />;

  return (
    <>
      {stage === "editor" ? (
        <Editor />
      ) : stage === "review" ? (
        <Review onPublish={() => setDialog("publish")} />
      ) : (
        <div className="pmb-page">
          <WorkspaceHead onOpen={setDialog} />
          <NextSteps onPublish={() => setDialog("publish")} onSync={() => setDialog("sync")} />
          <Catalogue />
        </div>
      )}
      {dialog === "import" && <ImportMoreModal onClose={close} />}
      {dialog === "upload" && <UploadPhotosModal onClose={close} />}
      {dialog === "csv" && <BulkUploadModal onClose={close} />}
      {dialog === "sync" && <SyncModal onClose={close} />}
      {dialog === "publish" && <PublishModal onClose={close} />}
    </>
  );
}

/* ── Header: account health, sync, add listings ───────── */

function WorkspaceHead({ onOpen }: { onOpen: (d: Dialog) => void }) {
  const flow = useFlow();
  const [addOpen, setAddOpen] = useState(false);
  const [connOpen, setConnOpen] = useState(false);
  const healthy = flow.state.searchTerms;
  const n = flow.products.length;

  return (
    <div className="pmb-head">
      <div>
        <h1 className="pm-title-lg">Amazon Listing</h1>
        <div className="pmb-head__sub">
          <span className="pm-caption pm-inline-icon">
            <MarketMark /> preeti@maayka.co.in · Amazon.in · {n} listings
          </span>
          <span className="pm-anchor">
            <button className={cx("pmb-conn", !healthy && "is-warn")} onClick={() => setConnOpen((o) => !o)} aria-expanded={connOpen}>
              {healthy ? <CircleCheck aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
              {healthy ? "Connection healthy" : "Better keywords available"}
              <ChevronDown aria-hidden="true" />
            </button>
            <Popover open={connOpen} onClose={() => setConnOpen(false)} className="pmb-conn-pop">
              <p className="pm-overline">Connection check</p>
              <IntegrationChecks compact minimal />
            </Popover>
          </span>
        </div>
      </div>
      <div className="pmb-head__actions">
        {/* Small (13px), the same size as Add listings next to it, at the user's request (2026-12-06) */}
        <Button variant="ghost" size="sm" icon={<RefreshCw />} onClick={() => onOpen("sync")}>
          {/* One span, so the button's flex gap doesn't add to the space before "with" (v3, 2026-12-05) */}
          <span>
            Sync<span className="pm-hide-sm"> with Seller Central</span>
          </span>
        </Button>
        <span className="pm-anchor">
          {/* Outline, not black: the page's main actions live in its sections (Review, Publish, Apply all). Small size at the user's request (2026-12-06) */}
          <Button variant="secondary" size="sm" icon={<Plus />} iconAfter={<ChevronDown />} onClick={() => setAddOpen((o) => !o)} aria-expanded={addOpen}>
            Add listings
          </Button>
          <Popover open={addOpen} onClose={() => setAddOpen(false)} align="end" className="pmb-add-pop">
            {[
              { id: "import" as const, icon: <MarketMark size={18} />, t: "Import more from Seller Central", d: "New, inactive or draft listings not in Dresma yet" },
              { id: "upload" as const, icon: <ImageUp aria-hidden="true" />, t: "Upload product photos", d: "ListAI writes the listing from your photos" },
              { id: "csv" as const, icon: <FileSpreadsheet aria-hidden="true" />, t: "Bulk upload", d: "Spreadsheet + images, for many SKUs at once" },
            ].map((o) => (
              <button
                key={o.id}
                className="pmb-add-opt"
                onClick={() => {
                  setAddOpen(false);
                  onOpen(o.id);
                }}
              >
                <span className="pmb-add-opt__icon">{o.icon}</span>
                <span>
                  {/* No "Recommended": many sellers and agencies start without a Seller Central account, so no
                      way in is right for everyone */}
                  <span className="pm-title-sm">{o.t}</span>
                  <span className="pm-caption">{o.d}</span>
                </span>
              </button>
            ))}
          </Popover>
        </span>
      </div>
    </div>
  );
}

/* ── Next steps: replaces the old pipeline tabs ──────────
   Only what needs the seller right now, in the order they'd do it. */

function NextSteps({ onPublish, onSync }: { onPublish: () => void; onSync: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const { items, run, lastRun, publish, publishIds, log } = flow.state;
  const all = Object.values(items);
  const n = (s: string) => all.filter((i) => i.status === s).length;
  const review = n("review");
  const scheduled = all.filter((i) => flow.isScheduled(i.id)).map((i) => i.id);
  // Approved and not yet scheduled: these go in the "ready to publish" step
  // Frozen by Pro touch: approved, but not ready to publish until our team delivers (2026-12-06)
  const approved = all.filter((i) => flow.canPublish(i.id)).length - scheduled.length;
  // Orders, revisions and extras our team is working on (all delivered with "Simulate delivery")
  const designer = all.filter((i) => i.designer.length > 0 || (i.revising?.length ?? 0) > 0 || !!i.extras?.order).length;
  // Extras are files for ads and tests: they arrive next to the listing, aren't reviewed and don't change the score,
  // so they're counted and described apart from Pro touch work (2026-12-06)
  const proN = all.filter((i) => i.designer.length > 0 || (i.revising?.length ?? 0) > 0).length;
  const extrasN = all.filter((i) => !!i.extras?.order).length;
  const errors = all.filter((i) => i.status === "error");
  const steps: React.ReactNode[] = [];

  // Keyword suggestions are offered from the header pill ("Better keywords available"), not repeated here.

  if (run === "running" && lastRun) {
    const done = lastRun.ids.filter((id) => items[id].status !== "generating").length;
    steps.push(
      <Step key="run" tone="ai" icon={<Spinner size={16} />} title={`ListAI is improving ${lastRun.ids.length} listing${lastRun.ids.length > 1 ? "s" : ""}`} text="Scores update as each listing finishes. Keeps running if you leave.">
        <span className="pmb-step__count">{done}/{lastRun.ids.length}</span>
        <Progress value={(done / lastRun.ids.length) * 100} label="Improvement progress" />
      </Step>,
    );
  }

  if (errors.length) {
    // One banner for all rejections: what's wrong in plain words, and a way straight to the fix.
    const first = errors[0];
    const names = errors.map((it) => flow.product(it.id).name);
    const one = errors.length === 1;
    const issues = issuesFor(first.id);
    steps.push(
      <Step
        key="rejected"
        tone="danger"
        icon={<CircleAlert />}
        title={one ? `Amazon rejected ${names[0]}` : `Amazon rejected ${errors.length} listings`}
        text={
          one
            ? `${issues.map((i) => i.problem).join(". ")}. Fix it and resubmit; the rest of your listings are live.`
            : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} each need a quick fix before they go live. The rest are live.`
        }
      >
        <Button variant="primary" onClick={() => flow.openEditor(first.id)}>
          {one ? "Fix it" : "Start fixing"}
        </Button>
      </Step>,
    );
  }

  if (review > 0 && run !== "running") {
    steps.push(
      <Step key="review" tone="warn" icon={<Check />} title={`${review} listing${review > 1 ? "s" : ""} ready for your review`} text="Compare before and after, then approve what should go to Amazon.">
        <Button variant="primary" iconAfter={<ArrowRight />} onClick={() => { flow.dismissRun(); flow.setStage("review"); }}>
          Review changes
        </Button>
      </Step>,
    );
  }

  if (approved > 0 && publish !== "running") {
    steps.push(
      <Step key="pub" tone="ok" icon={<Rocket />} title={`${approved} approved, ready to publish`} text="Nothing changes on Amazon until you publish.">
        <Button variant={review ? "secondary" : "primary"} onClick={onPublish}>
          Publish to Amazon
        </Button>
      </Step>,
    );
  }

  // Scheduled for tonight: nothing on Amazon changes until 2:00 AM. The prototype can't wait, so it simulates it.
  if (scheduled.length && publish !== "running") {
    steps.push(
      <Step key="scheduled" tone="info" icon={<CalendarClock />} title={`${scheduled.length} listing${scheduled.length > 1 ? "s" : ""} scheduled for 2:00 AM tonight`} text="Nothing changes on Amazon until then. Edit one and it leaves the schedule until you approve it again.">
        <Button variant="ghost" onClick={() => { flow.cancelSchedule(); notify({ message: "Schedule cancelled. The listings stay approved." }); }}>
          Cancel schedule
        </Button>
        <Button onClick={() => flow.startPublish(scheduled)}>Publish now</Button>
        <SimButton onClick={() => flow.startPublish(scheduled)}>Simulate 2:00 AM</SimButton>
      </Step>,
    );
  }

  if (publish === "running") {
    const done = publishIds.filter((id) => items[id].status !== "publishing").length;
    steps.push(
      <Step key="publishing" tone="info" icon={<Spinner size={16} />} title={`Publishing ${publishIds.length} listing${publishIds.length > 1 ? "s" : ""} to Amazon`} text="Amazon usually shows changes within 15 minutes.">
        <span className="pmb-step__count">{done}/{publishIds.length}</span>
        <Progress value={(done / publishIds.length) * 100} label="Publishing progress" />
      </Step>,
    );
  }

  // The latest thing that moved the catalogue score, until the seller dismisses it.
  if (log.length > flow.state.seenLog && publish !== "running" && !errors.length) {
    steps.push(
      <Step
        key="log"
        tone="ok"
        icon={<CircleCheck />}
        title={log[0].text}
        text={
          log[0].to === log[0].from
            ? // Only listings added (sync, upload) bring new ones in; a publish or a fix just moves too little to show (2026-12-06)
              /^(Synced|Added|Imported)/.test(log[0].text)
              ? "Catalogue score unchanged: the new listings score close to your average."
              : "Catalogue score unchanged: too small a change to move the average across all your listings."
            : log[0].to > log[0].from
              ? "Catalogue score went up."
              : "Catalogue score went down: new or edited listings score below your average. See the recommendations to lift them."
        }
      >
        <Lift from={log[0].from} to={log[0].to} />
        <button className="pm-icon-btn" aria-label="Dismiss" onClick={flow.dismissLog}>
          <X aria-hidden="true" />
        </button>
      </Step>,
    );
  }

  if (designer > 0) {
    steps.push(
      <Step
        key="designer"
        tone="pro"
        icon={<Clock />}
        title={[proN > 0 && `${proN} listing${proN > 1 ? "s" : ""} with Pro touch`, extrasN > 0 && `${proN > 0 ? "extras" : "Extras"} on the way for ${extrasN} listing${extrasN > 1 ? "s" : ""}`].filter(Boolean).join(", ")}
        text={
          proN > 0 && extrasN > 0
            ? "Our team delivers within 48 hours. Pro touch work joins your review; extras arrive next to the listing, with nothing to review."
            : proN > 0
              ? "Our team delivers within 48 hours, then the work joins your review. Pro touch always meets the score benchmark."
              : "Our team delivers within 48 hours. The files arrive next to each listing: nothing to review, and the score doesn't change."
        }
      >
        <SimButton onClick={() => { flow.deliverDesigners(); notify({ tone: "success", message: proN > 0 ? "Pro touch delivered and waiting for your review." : "Extras delivered next to the listing." }); }}>
          Simulate delivery
        </SimButton>
      </Step>,
    );
  }

  // Only once something has gone live: right after import, nothing on Seller Central can have changed yet.
  if (flow.state.syncs === 0 && !steps.length && all.some((i) => i.live.length > 0)) {
    steps.push(
      <Step key="sync" tone="info" icon={<RefreshCw />} title="Seller Central has changes since your import" text="Some listings were edited on Amazon and new ones were added.">
        <Button onClick={onSync}>
          See changes
        </Button>
      </Step>,
    );
  }

  if (!steps.length) return null;
  return (
    <section className="pmb-steps" aria-label="Next steps">
      {steps}
    </section>
  );
}

function Step({ tone, icon, title, text, children }: { tone: "ok" | "warn" | "danger" | "ai" | "info" | "pro"; icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={cx("pmb-step", `is-${tone}`)}>
      <span className="pmb-step__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="pmb-step__text">
        <span className="pm-title-sm">{title}</span>
        <span className="pm-caption">{text}</span>
      </span>
      {children && <span className="pmb-step__act">{children}</span>}
    </div>
  );
}

/* ── Connection check ──────────────────────────────── */

function IntegrationChecks({ compact, onlyMissing, minimal }: { compact?: boolean; onlyMissing?: boolean; minimal?: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const [granting, setGranting] = useState(false);
  const [tip, setTip] = useState(false);
  const ok = flow.state.searchTerms;
  const checks = [
    { t: "Marketplace", short: "Amazon.in · INR · English", d: "Amazon.in · INR · English", pass: true },
    { t: "Listings read & write access", short: "Read & write access", d: "Needed to publish improvements", pass: true },
    { t: "Brand Registry found: Maayka Apparel, Maayka Feet", short: "Brand Registry: 2 brands", d: "Both Maayka brands can publish A+ content", pass: true },
    flow.state.autoSync
      ? { t: "Daily sync from Seller Central", short: "Daily sync", d: "Edits and new listings come in once a day. You can also sync any time.", pass: true }
      : { t: "Sync is manual", short: "Manual sync", d: "Use Sync to bring in edits and new listings from Seller Central.", pass: true },
    flow.state.salesData
      ? { t: "Sales and stock reports", short: "Sales reports shared", d: "Used for Insights only. Never shared, never compared with other sellers.", pass: true }
      : { t: "Sales and stock reports not shared", short: "Sales reports not shared", d: "What to fix next is ranked by score. Share sales reports from Insights any time.", pass: true, off: true },
    { t: ok ? "Keyword suggestions use your search terms" : "Get better keyword suggestions", short: ok ? "Search terms shared" : "Search terms", d: ok ? "The words your shoppers actually type, from Amazon Brand Analytics" : "Share your Amazon search terms so we suggest the words your shoppers actually use.", pass: ok },
  ] as { t: string; short: string; d: string; pass: boolean; off?: boolean }[];
  return (
    <ul className={cx("pmb-int", compact && "is-compact", minimal && "is-minimal")}>
      {checks.filter((c) => !onlyMissing || !c.pass).map((c) => (
        <li key={c.t} className={c.off ? "is-off" : c.pass ? "is-pass" : "is-warn"}>
          {/* A choice the seller made isn't a fault: a dash, not a warning */}
          {c.off ? <Minus aria-hidden="true" /> : c.pass ? <CircleCheck aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
          {c.pass ? (
            minimal ? (
              <span className="pmb-int__line">{c.short}</span>
            ) : (
              <span>
                <span className="pm-title-sm">{c.t}</span>
                <span className="pm-caption">{c.d}</span>
              </span>
            )
          ) : (
            <span className="pmb-int__title">
              <span className={minimal ? "pmb-int__line" : "pm-title-sm"}>{minimal ? c.short : c.t}</span>
              <span className="pm-anchor">
                <button className="pmb-info" aria-label="About keyword suggestions" aria-expanded={tip} onClick={() => setTip((o) => !o)}>
                  <Info aria-hidden="true" />
                </button>
                <Popover open={tip} onClose={() => setTip(false)} align={minimal ? "end" : "start"} className="pmb-tip pmb-tip--up">
                  <p className="pm-caption">{c.d}</p>
                </Popover>
              </span>
            </span>
          )}
          {!c.pass && (
            <Button
              size="sm"
              icon={granting ? <Spinner size={13} /> : undefined}
              aria-busy={granting || undefined}
              title="Re-authorizes Dresma on Amazon to share your Brand Analytics search terms"
              onClick={() => {
                if (granting) return;
                setGranting(true);
                setTimeout(() => {
                  flow.reauthorize();
                  setGranting(false);
                  notify({ tone: "success", message: "Search terms shared. Keyword suggestions now use the words your shoppers type." });
                }, 1100);
              }}
            >
              {/* The header popover is narrow: the row already says "Search terms", so the button only needs the verb. */}
              {minimal ? (granting ? "Sharing" : "Share") : granting ? "Sharing search terms" : "Share search terms"}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ── First run ─────────────────────────────────────────────
   1. Integrate: a popup covers the sign-in and approval that happen on Amazon (Professional plan only).
   2. It confirms the account is authenticated and shows the connection check.
   3. The popup closes on the import step. Nothing changes on Amazon until they publish. */

const authSteps = ["Signing in on Amazon", "Approving Dresma's access", "Checking marketplace and permissions", "Looking for Brand Registry"];
const SCAN_STEPS = 5;
const scanStepsFor = (n: number) => [`Reading ${n} listings`, "Detecting category and sub-category", "Finding missing details, images and A+", "Scoring against each category's guidelines", "Ranking what to fix first"];

function Connect() {
  const flow = useFlow();
  const { shell } = flow;
  const notify = useToast();
  const [authOpen, setAuthOpen] = useState(false);
  const [planInfo, setPlanInfo] = useState(false);
  const [draftTip, setDraftTip] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [skipDrafts, setSkipDrafts] = useState(true);
  // Sales and stock reports are asked for, not assumed: ticked by default because Insights needs them, but a seller
  // can connect listings only and the tool still works (2026-12-06)
  const [shareSales, setShareSales] = useState(flow.state.salesData);
  const [authStep, setAuthStep] = useState(0);
  const authDone = authStep >= authSteps.length;

  useEffect(() => {
    if (!authOpen || authDone) return;
    const t = setTimeout(() => setAuthStep((s) => s + 1), authStep === 0 ? 1200 : 800);
    return () => clearTimeout(t);
  }, [authOpen, authStep, authDone]);

  const integrate = () => {
    // Saved now, so the connection check inside the popup already reflects the choice
    flow.setSalesData(shareSales);
    setAuthStep(0);
    setAuthOpen(true);
  };
  const finishAuth = () => {
    setAuthOpen(false);
    setConnected(true);
  };

  return (
    <div className="pmb-connectpage">
      <div className="pmb-page">
      <div className="pmb-head">
        <div>
          <h1 className="pm-title-lg">Amazon Listing</h1>
          <p className="pm-caption pmb-connect__lede">Scores every listing against its category&apos;s guidelines, shows the biggest wins first and fixes them in your brand. You approve everything before it goes live.</p>
        </div>
      </div>

      <div className="pmb-connect">
        <section className="pm-card pmb-connect__card is-primary" aria-live="polite">
          {!connected ? (
            <>
              <span className="pmb-connect__icon">
                <Store aria-hidden="true" />
              </span>
              <h2 className="pm-title-lg pmb-connect__title">Connect Amazon Seller Central</h2>

              <div className="pmb-plan">
                <span className="pmb-plan__q">
                  Have a Professional selling plan?
                  <span className="pm-anchor">
                    <button className="pmb-info" aria-label="Why a Professional selling plan is needed" aria-expanded={planInfo} onClick={() => setPlanInfo((o) => !o)}>
                      <Info aria-hidden="true" />
                    </button>
                    <Popover open={planInfo} onClose={() => setPlanInfo(false)} className="pmb-tip">
                      <p className="pm-caption">Amazon only lets Professional accounts connect apps. Sign in as the account&apos;s primary user so every permission can be approved.</p>
                    </Popover>
                  </span>
                </span>
                <button className="pmb-link" onClick={() => setHelpOpen(true)}>
                  Not yet? Get help
                </button>
              </div>

              <div className="pmb-perms">
                <p className="pm-overline">Dresma will ask Amazon to</p>
                <ul>
                  <li>
                    <Eye aria-hidden="true" /> Read your listings, images and categories
                  </li>
                  <li>
                    <Award aria-hidden="true" /> Check Brand Registry, so A+ content can be published
                  </li>
                  <li>
                    <Send aria-hidden="true" /> Publish only the changes you approve
                  </li>
                </ul>
                {/* The one permission that's optional, with the reason next to it: why a listing tool wants revenue,
                    and what it will never do with it (2026-12-06) */}
                <div className="pmb-perms__opt">
                  <Checkbox checked={shareSales} onChange={setShareSales} label="Read sales and stock reports (optional)" />
                  <p className="pm-caption">So Insights can show which listings sell, what to fix next and whether changes worked. Never shared, never compared with other sellers.</p>
                </div>
              </div>

              <Button variant="primary" size="lg" className="pmb-connect__cta" iconAfter={<ExternalLink />} onClick={integrate}>
                Integrate an Amazon Seller Central account
              </Button>
              <p className="pm-caption pmb-connect__safe">
                <ShieldCheck aria-hidden="true" /> Nothing changes on Amazon until you publish · Disconnect any time
              </p>
            </>
          ) : (
            <>
              <ConnectedAccount brand="Brands: Maayka Apparel, Maayka Feet" />
              {!flow.state.searchTerms && <IntegrationChecks compact onlyMissing />}
              {!flow.state.salesData && <p className="pm-caption pmb-connect__note">Listings only: sales and stock reports aren&apos;t shared. You can share them later from Insights.</p>}

              <div className="pmb-connect__block pmb-import">
                <h3 className="pm-title-sm">Import your listings</h3>
                <p className="pm-body pmb-muted">
                  We found <strong>{maayka.length} active listings</strong>{skipDrafts ? "" : ` and ${DRAFTS} drafts`} on Amazon.in.
                </p>
                <ul className="pmb-next">
                  <li>
                    <Download aria-hidden="true" /> Copies titles, images, A+ and categories into Dresma
                  </li>
                  <li>
                    <Gauge aria-hidden="true" /> Scores each one against its category&apos;s guidelines and lists what&apos;s missing
                  </li>
                  <li>
                    <ShieldCheck aria-hidden="true" /> Nothing changes on Amazon until you review and publish
                  </li>
                </ul>
                <div className="pmb-option">
                  <Checkbox checked={skipDrafts} onChange={setSkipDrafts} label={`Skip ${DRAFTS} draft listings for now`} />
                  <span className="pm-anchor">
                    <button className="pmb-info" aria-label="About draft listings" aria-expanded={draftTip} onClick={() => setDraftTip((o) => !o)}>
                      <Info aria-hidden="true" />
                    </button>
                    <Popover open={draftTip} onClose={() => setDraftTip(false)} className="pmb-tip pmb-tip--up">
                      <p className="pm-caption">You can import them later from Add listings.</p>
                    </Popover>
                  </span>
                </div>
                <Button variant="primary" size="lg" className="pmb-connect__cta" onClick={() => { flow.setImportDrafts(!skipDrafts); shell.startImport(); }}>
                  Import {skipDrafts ? maayka.length : maayka.length + DRAFTS} listings
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
      </div>

      {/* Info rail: docked to the right on wide screens so the main area is free for the one task, connecting (2026-12-07) */}

        <div className="pmb-sidecol pmb-rail">
        <aside className="pmb-side" aria-labelledby="pmb-side-title">
          <h2 id="pmb-side-title" className="pm-title-sm">
            What Amazon recommends, and how Dresma covers it
          </h2>
          <ul className="pmb-side__list">
            <li>
              <span className="pmb-side__icon">
                <MousePointerClick aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">Conversion</span>
                <span className="pm-caption">A pure-white main image, several angles and the words buyers search for. Dresma checks each one and fills the gaps.</span>
              </span>
            </li>
            <li>
              <span className="pmb-side__icon">
                <Eye aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">Engagement</span>
                <span className="pm-caption">Lifestyle views, a video and an infographic show size, use and key specs. Dresma adds what&apos;s missing.</span>
              </span>
            </li>
            <li>
              <span className="pmb-side__icon">
                <TrendingUp aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">Sales</span>
                <span className="pm-caption">
                  <strong className="pmb-side__num">Up to 20% more sales</strong> from Premium A+ and up to 8% from Basic A+, according to Amazon. Dresma builds both.
                </span>
              </span>
            </li>
          </ul>
          <p className="pm-caption pmb-side__src">
            Amazon&apos;s own figures, not a guarantee.{" "}
            <a href="https://sell.amazon.com/tools/a-content" target="_blank" rel="noreferrer">
              Source
            </a>
          </p>
        </aside>

        {/* What the manager gets once listings are in: Insights. No figures before import, only what the data will
            show and where it comes from, so nothing is promised that doesn't exist yet. Same blue: information. */}
        <aside className="pmb-side" aria-labelledby="pmb-side-ins">
          <h2 id="pmb-side-ins" className="pm-title-sm">
            After import: Insights
          </h2>
          <ul className="pmb-side__list">
            <li>
              <span className="pmb-side__icon">
                <LineChart aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">How each listing sells</span>
                <span className="pm-caption">Sessions, unit session % and revenue over the last 30 days, from your Seller Central reports.</span>
              </span>
            </li>
            <li>
              <span className="pmb-side__icon">
                <Search aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">What shoppers search</span>
                <span className="pm-caption">Top search terms for each listing and which ones the title misses, from Brand Analytics.</span>
              </span>
            </li>
            <li>
              <span className="pmb-side__icon">
                <PackageSearch aria-hidden="true" />
              </span>
              <span>
                <span className="pm-title-sm">What&apos;s coming</span>
                <span className="pm-caption">Stock running low, fees per sale and the season ahead for each category.</span>
              </span>
            </li>
          </ul>
          <p className="pm-caption pmb-side__src pmb-side__access">
            <Lock aria-hidden="true" /> Visible to admins and managers
          </p>
        </aside>
        </div>

      {helpOpen && (
        <Modal
          open
          size="md"
          onClose={() => setHelpOpen(false)}
          title="Need help with Seller Central?"
          description="No Professional selling plan yet, or not the primary user? Our team can set it up with you."
          footer={
            <>
              <Button onClick={() => setHelpOpen(false)}>Not now</Button>
              <Button
                variant="primary"
                onClick={() => {
                  setHelpOpen(false);
                  notify({ tone: "success", message: "Thanks. Our team will contact you within one business day." });
                }}
              >
                Request a call
              </Button>
            </>
          }
        >
          <ul className="pmb-next">
            <li>
              <BadgeCheck aria-hidden="true" /> Upgrade to the Professional selling plan
            </li>
            <li>
              <KeyRound aria-hidden="true" /> Connect as the account&apos;s primary user
            </li>
            <li>
              <Award aria-hidden="true" /> Enrol in Brand Registry to publish A+ content
            </li>
          </ul>
        </Modal>
      )}

      {authOpen && (
        <Modal
          open
          size="md"
          className="pmb-auth-modal"
          onClose={() => setAuthOpen(false)}
          title={authDone ? "Account authenticated" : "Connecting to Amazon"}
          description={authDone ? undefined : "Sign-in and approval happen on Amazon's side. Dresma never sees your password."}
          footer={
            authDone ? (
              <Button variant="primary" iconAfter={<ArrowRight />} onClick={finishAuth}>
                Continue to import
              </Button>
            ) : (
              <Button onClick={() => setAuthOpen(false)}>Cancel</Button>
            )
          }
        >
          {authDone ? (
            <div className="pmb-auth">
              <ConnectedAccount brand="Brands: Maayka Apparel, Maayka Feet" />
              <p className="pm-overline">Connection check</p>
              <IntegrationChecks compact />
              {!flow.state.searchTerms && <p className="pm-caption">Optional: you can import now and share search terms later.</p>}
            </div>
          ) : (
            <div className="pmb-auth">
              <div className="pmb-auth__link" aria-hidden="true">
                <span className="pmb-auth__tile">
                  <span className="pmb-dresma-mark" />
                </span>
                <span className="pmb-auth__dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="pmb-auth__tile">
                  <MarketMark size={32} />
                </span>
              </div>
              <ol className="pmb-scan">
                {authSteps.map((s, i) => (
                  <li key={s} className={cx(i < authStep && "is-done", i === authStep && "is-active")}>
                    <span className="pmb-scan__dot">{i < authStep ? <Check aria-hidden="true" /> : i === authStep ? <Spinner size={12} /> : null}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

/** The account the seller just connected: the headline of the connected state. */
function ConnectedAccount({ brand }: { brand?: string }) {
  return (
    <div className="pmb-account">
      <span className="pmb-account__mark" aria-hidden="true">
        <MarketMark size={28} />
      </span>
      <span className="pmb-account__text">
        <span className="pm-title-sm">preeti@maayka.co.in</span>
        <span className="pm-caption">Amazon.in · Seller Central{brand ? ` · ${brand}` : ""}</span>
      </span>
      <span className="pmb-account__status">
        <CircleCheck aria-hidden="true" /> Connected
      </span>
    </div>
  );
}

/** Listings travelling from the Amazon store into Dresma while the catalogue imports. */
function DataFlow({ count, total }: { count: number; total: number }) {
  return (
    <div className="pmb-flow">
      <div className="pmb-flow__row" aria-hidden="true">
        <span className="pmb-flow__node">
          <span className="pmb-flow__tile">
            <MarketMark size={30} />
          </span>
          <span className="pmb-flow__label">Amazon store</span>
        </span>
        <span className="pmb-flow__track">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className="pmb-flow__packet" style={{ animationDelay: `${i * 0.5}s` }}>
              <b />
              <b />
            </i>
          ))}
        </span>
        <span className="pmb-flow__node">
          <span className="pmb-flow__tile is-dresma">
            <span className="pmb-dresma-mark" />
          </span>
          <span className="pmb-flow__label">Dresma</span>
        </span>
      </div>
      <p className="pm-caption pmb-flow__count" aria-live="polite">
        <strong>{count}</strong> of {total} listings in Dresma
      </p>
    </div>
  );
}


/* ── Importing: the listing page builds itself behind the progress popup ──────────
   The seller lands on the page their listings are going to, as a skeleton in its real layout, under a progress
   dialog that stays until the import is done (2026-12-01: no "Run in background"; it can't be closed or skipped,
   because the page behind has nothing to act on yet). It closes itself and the score reveal plays. No half-made
   score is ever shown. The shimmer stops under "reduce motion" (global rule in components.css). */

const SCORE_STEP = 3; // "Scoring against each category's guidelines"
const RANK_STEP = 4; // "Ranking what to fix first"

function Importing() {
  const { shell, state } = useFlow();
  const notify = useToast();
  const [step, setStep] = useState(0);
  const total = maayka.length + (state.importDrafts ? DRAFTS : 0);
  const scanSteps = scanStepsFor(total);
  // Listings land one at a time during the first steps; all 24 are in before scoring starts
  const [count, setCount] = useState(0);
  const catsKnown = step >= 2;

  useEffect(() => {
    const t = setInterval(() => setStep((x) => x + 1), 1300);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (count >= total) return;
    const t = setTimeout(() => setCount((n) => n + 1), (SCORE_STEP * 1300 - 300) / total);
    return () => clearTimeout(t);
  }, [count, total]);
  useEffect(() => {
    if (step >= SCAN_STEPS) {
      playScoreReveal();
      shell.finishImport(catalogProducts());
      notify({ tone: "success", message: `${total} listings imported, categorised and scored.` });
    }
  }, [step, shell, notify, total]);

  const current = scanSteps[Math.min(step, scanSteps.length - 1)];
  // While the popup is up, the page behind is pure skeleton: only the title and account line are real
  const quiet = true;
  const sk = (text: ReactNode, w: number, h = 12) => (quiet ? <span className="pm-skel pmb-sk is-inline" style={{ width: w, height: h }} /> : text);

  return (
    <div className="pmb-page pmb-importing" aria-busy="true">
      <p className="pm-sr-only" aria-live="polite">
        Importing listings, {count} of {total}. {current}.
      </p>

      <div className="pmb-head">
        <div>
          <h1 className="pm-title-lg">Amazon Listing</h1>
          <div className="pmb-head__sub">
            <span className="pm-caption pm-inline-icon">
              <MarketMark /> preeti@maayka.co.in · Amazon.in · {total} listings
            </span>
          </div>
        </div>
      </div>


      {/* Listing health: real headings, skeleton data until scoring is done */}
      <section className="pm-card pmb-health" aria-label="Listing health, scoring">
        <div className="pmb-health__head">
          <h2 className="pm-title-md">{sk("Listing health", 120, 16)}</h2>
          <span className="pm-skel pmb-sk" style={{ width: 110, height: 12 }} />
        </div>
        <div className="pmb-health__main">
          <div className="pmb-health__top">
            <h3 className="pm-overline">{sk("Listings by score", 120, 10)}</h3>
            <span className="pmb-health__hint">{sk(step >= SCORE_STEP ? "Scoring…" : "Waiting for listings…", 110, 10)}</span>
          </div>
          <span className="pm-skel pmb-sk" style={{ height: 28 }} />
          <span className="pmb-importing__legend">
            <span className="pm-skel pmb-sk" style={{ width: 80, height: 10 }} />
            <span className="pm-skel pmb-sk" style={{ width: 100, height: 10 }} />
            <span className="pm-skel pmb-sk" style={{ width: 84, height: 10 }} />
          </span>
        </div>
        <div className="pmb-health__score">
          <h3 className="pm-overline">{sk("Catalogue score", 110, 10)}</h3>
          <div className="pmb-health__scorebody">
            <span className="pm-skel pmb-importing__ring" />
            <div className="pmb-health__scoretext">
              <span className="pm-skel pmb-sk" style={{ width: 180, height: 12 }} />
              <span className="pm-skel pmb-sk" style={{ width: 140, height: 10 }} />
            </div>
          </div>
        </div>
      </section>

      {/* ListAI recommendations: same collapsed header as the real card */}
      <section className="pm-card pmb-recs" aria-label="ListAI recommendations, ranking">
        <div className="pmb-recs__titles">
          <span className="pm-overline pm-inline-icon pmb-ai-text">
            {quiet ? sk(null, 150, 10) : (
              <>
                <ListAIIcon /> <ListAI /> recommendations
              </>
            )}
          </span>
          <span className="pm-title-md">{sk("Fix one gap across every listing that has it", 320, 16)}</span>
          <span className="pm-caption">{sk(step >= RANK_STEP ? "Ranking what to fix first…" : "Ready once every listing is scored", 260, 12)}</span>
        </div>
      </section>

      {/* Listings: rows become real as they arrive */}
      <section className="pm-card pmb-table" aria-label="Listings, importing">
        <div className="pmb-table__bar">
          <h2 className="pm-title-md">{sk("Listings", 80, 16)}</h2>
        </div>
        <div className="pmb-rows" role="table" aria-label="Listings">
          <div className="pmb-row pmb-row--head" role="row">
            <span role="columnheader" />
            <span role="columnheader">{sk(<>Product · <ListAI /> category</>, 140, 8)}</span>
            <span role="columnheader">{sk("Score", 50, 8)}</span>
            <span role="columnheader">{sk("Can improve", 80, 8)}</span>
            <span role="columnheader">{sk("Status", 50, 8)}</span>
            <span role="columnheader" />
          </div>
          {maayka.map((c, i) =>
            !quiet && i < count ? (
              <div key={c.id} role="row" className="pmb-row pmb-importing__row is-in">
                <span role="cell" />
                <span role="cell" className="pmb-row__product">
                  <Thumb name={c.name} />
                  <span>
                    <span className="pm-title-sm pmb-ellipsis">{c.name}</span>
                    <span className="pmb-row__meta pm-caption">{catsKnown ? `${c.audience} › ${c.sub}` : "Detecting category…"}</span>
                  </span>
                </span>
                <span role="cell">
                  <span className="pm-skel pmb-sk" style={{ width: 96, height: 8 }} />
                </span>
                <span role="cell">
                  <span className="pm-skel pmb-sk" style={{ width: 72, height: 20 }} />
                </span>
                <span role="cell" className="pm-caption">
                  Scoring…
                </span>
                <span role="cell" />
              </div>
            ) : (
              <div key={c.id} role="row" className="pmb-row pmb-importing__row" aria-hidden="true">
                <span role="cell" />
                <span role="cell" className="pmb-row__product">
                  <span className="pm-skel pmb-sk" style={{ width: 40, height: 40, flex: "none" }} />
                  <span>
                    <span className="pm-skel pmb-sk" style={{ width: 180, height: 12 }} />
                    <span className="pm-skel pmb-sk" style={{ width: 110, height: 10 }} />
                  </span>
                </span>
                <span role="cell">
                  <span className="pm-skel pmb-sk" style={{ width: 96, height: 8 }} />
                </span>
                <span role="cell">
                  <span className="pm-skel pmb-sk" style={{ width: 72, height: 20 }} />
                </span>
                <span role="cell">
                  <span className="pm-skel pmb-sk" style={{ width: 80, height: 20 }} />
                </span>
                <span role="cell" />
              </div>
            ),
          )}
        </div>
      </section>

      {/* Can't be closed: no ×, Esc or outside click; it closes itself when everything is scored and ranked */}
        <Modal
          open
          size="md"
          className="pmb-auth-modal pmb-importing__modal"
          onClose={() => {}}
          hideClose
          title="Importing and scoring"
          description="About a minute for most catalogues. This closes by itself when your listings are ready."
          footer={
            <p className="pmb-importing__status" tabIndex={-1} data-autofocus>
              <Spinner size={14} /> {step >= RANK_STEP ? "Ranking what to fix first…" : step >= SCORE_STEP ? "Scoring your listings…" : "Analysing your listings…"}
            </p>
          }
        >
          <div className="pmb-auth">
            <DataFlow count={count} total={total} />
            <ol className="pmb-scan">
              {scanSteps.map((st, i) => (
                <li key={st} className={cx(i < step && "is-done", i === step && "is-active")}>
                  <span className="pmb-scan__dot">{i < step ? <Check aria-hidden="true" /> : i === step ? <Spinner size={12} /> : null}</span>
                  {st}
                </li>
              ))}
            </ol>
          </div>
        </Modal>
    </div>
  );
}
