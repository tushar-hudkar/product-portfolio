"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, BarChart3, CalendarClock, RotateCcw, Check, CircleCheck, ChevronDown, ChevronRight, Camera, Clock, Gem, Lock, Pencil, Smartphone, Star, Plus, Upload } from "../core/components/icons";
import { Button, cx, scoreBand } from "../core/components/ui";
import { Segmented, Spinner, Switch, Tooltip } from "../core/components/controls";
import { useToast } from "../core/components/toast";
import { Modal, Popover } from "../core/components/overlay";
import { FixDrawer, listOf } from "./fix-drawer";
import { ExtrasOrder, ExtrasStatus } from "./extras";
import { ImageViewer, type ViewerItem } from "./viewer";
import { RejectionPanel, ResubmittedNote } from "./rejection";
import { bulletsWithIssues, issuesFor, titleWithIssues } from "./rejections";
import { aplusCredits, kitOf, partLabel, revisionWaits, bulletsFor, thinBullets, creditsFor, descriptionsFor, fixes, galleryOf, gainOf, keywordsFor, titlesFor, type FixId, type Img, type Tier } from "./data";
import { adviceFor, applyFix as applyAsset, scoreOf } from "./data";
import { useFlow } from "./store";
import { APlusPreview, aplusImages, BrandField, HowScoring, ListAIIcon, ListingScore, ImageTile, Lift, proTouchTip, ReachLines, ScoreBreakdown, StatusBadge, Thumb } from "./parts";
import { highlight } from "./review";
import { CustomPackage } from "./custom-package";
import { AddPhotos } from "./photos";
import { AssetActions, APlusActions, originOf } from "./asset-actions";
import { BulletsField, CopyField, type CopyOrigin } from "./copy-field";
import { KeywordChips } from "./keywords";
import { CategoryField } from "./category";
import { DesktopNote, useIsMobile } from "./mobile";
import { detailsFor, idsFor, offerFor, variationsFor } from "./facts";
import { Identifiers, ProductDetails, SearchTerms, SyncLine, VariationsField } from "./product-facts";
import { insightsFor } from "./insights";
import { infographicTextFor, savedInfographicText } from "./infographic-text";
import { aplusTextFor, savedAplusText } from "./aplus-text";
import { InsightsPanel } from "./insights-panel";

const backLabel = { catalogue: "Amazon Listing", review: "Review" } as const;
/** Who made a thumbnail, shown as a small icon on hover. */
const slotOrigin = { ai: "made by ListAI", photo: "your photo", pro: "made by Pro touch", amazon: "from Amazon" } as const;

/** Slots follow the score rules: 3 angles, 2 lifestyle views, an infographic and a video. */
const slots: { key: string; label: string; fix: FixId; pts: string }[] = [
  { key: "main", label: "Main", fix: "angle", pts: "+5" },
  { key: "angle-1", label: "Angle", fix: "angle", pts: "+5" },
  { key: "angle-2", label: "Angle", fix: "angle", pts: "+5" },
  { key: "life-0", label: "Lifestyle", fix: "lifestyle", pts: "+10" },
  { key: "life-1", label: "Lifestyle", fix: "lifestyle", pts: "+5" },
  { key: "info", label: "Infographic", fix: "infographic", pts: "+15" },
  // A recreated, editable version of an imported infographic sits right after the original (only when it exists)
  { key: "info-new", label: "Infographic", fix: "infographic", pts: "" },
  { key: "video", label: "Video", fix: "video", pts: "+15" },
];

/**
 * The product page: layout (gallery + A+ · content · score card + expert help)
 * with Flow B's score breakdown, slot-by-slot generation and Amazon preview.
 */
export function Editor() {
  const flow = useFlow();
  const id = flow.state.editorId;
  // Moving between listings starts each page fresh, at the top.
  useEffect(() => {
    document.querySelector(".pm-main")?.scrollTo({ top: 0 });
  }, [id]);
  return id ? <EditorPage key={id} id={id} /> : null;
}

function EditorPage({ id }: { id: string }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const it = flow.state.items[id];
  const [tab, setTab] = useState<"content" | "preview">("content");
  const [busy, setBusy] = useState<FixId | null>(null);
  const [active, setActive] = useState("main");
  /** Pro touch order: open (true), or opened from one item (the video slot, Premium A+). */
  const [pkg, setPkg] = useState<boolean | FixId>(false);
  const [extras, setExtras] = useState(false);
  const [rollback, setRollback] = useState(false);
  const [fixAll, setFixAll] = useState(false);
  const [photos, setPhotos] = useState(false);
  /** Large image viewer: which set is open (the gallery or A+) and at which image, or null. */
  /** Which A+ shows when a recreated version sits next to the original. */
  const [aplusView, setAplusView] = useState<"new" | "original">("new");
  const [viewer, setViewer] = useState<{ set: "gallery" | "aplus"; at: number } | null>(null);
  // Phone: a companion view. Review, approve, one-tap AI fixes and photos work here; editing is on desktop.
  const mobile = useIsMobile();
  const [partsOpen, setPartsOpen] = useState(false);
  const [flash, setFlash] = useState(0);
  // The "done" message reports the points the run actually added, read once the score has moved: a ListAI result
  // can land below the benchmark, so the promised +4 may be +2. (2026-12-06)
  const doneRef = useRef<{ what: string; from: number; cost: number } | null>(null);
  const scoreNow = it ? flow.pendingScore(id) : 0;
  useEffect(() => {
    const d = doneRef.current;
    if (!d) return;
    doneRef.current = null;
    const got = scoreNow - d.from;
    setFlash(got);
    setTimeout(() => setFlash(0), 1600);
    notify({ tone: "success", message: `${d.what} done · +${got} pt${got === 1 ? "" : "s"} · ${d.cost} cr` });
  }, [scoreNow, notify]);
  /** The listing that was rejected when the seller opened it here, so the "accepted" note shows only right after fixing. */
  const [openedRejected, setOpenedRejected] = useState<string | null>(() => (flow.state.items[id]?.status === "error" ? id : null));

  if (!p || !it) return null;
  const was = flow.liveAssets(id);
  const a = flow.pendingAssets(id);
  // The gallery, plus words the seller typed (a ListAI infographic re-renders with them) and a recreated infographic
  // next to its original (or in its place once the original is deleted)
  const remadeInfo = a.infographic ? it.remade?.infographic : undefined;
  const remadeA = a.aplus !== "none" ? it.remade?.aplus : undefined;
  const aplusShowsNew = !!remadeA && (aplusView === "new" || !remadeA.original);
  /** A+ made by ListAI (not imported, not Pro touch): its typed words and regenerated layout show too. */
  const aplusAi = a.aplus === "basic" && it.fixed.concat(it.live).includes("aplus") && !it.expert.includes("aplus");
  const base = galleryOf(a, was, it.index, it.variant, p.name, it.regen);
  /** The product photo a drawn infographic is built around. */
  const productSrc = base[0]?.src;
  const gallery: Img[] = base.flatMap((g): Img[] => {
    if (g.key !== "info") return [g];
    const typed = g.generated ? savedInfographicText(id, "info") : undefined;
    const own: Img = typed ? { ...g, real: false, copy: typed, src: productSrc ?? g.src } : g;
    if (!remadeInfo) return [own];
    const fresh: Img = {
      key: "info-new",
      kind: "infographic",
      src: productSrc ?? g.src,
      generated: true,
      real: false,
      contain: true,
      title: g.title,
      features: g.features,
      layout: 1 + (it.regen?.infographic ?? 0),
      copy: savedInfographicText(id, "info-new") ?? infographicTextFor(p.name),
    };
    return remadeInfo.original ? [own, fresh] : [fresh];
  });
  /** Not on Amazon yet: the gallery is built against Amazon's version, so "generated" means made here and not live. */
  const notLive = (img: Img) => !!img.generated;
  const byKey = Object.fromEntries(gallery.map((g) => [g.key, g]));
  const current = byKey[active] ?? gallery[0];
  // Large viewer: every image in the gallery, in slot order, with its slot name
  // (repeated names are numbered: "Angle 1", "Angle 2"), so "2 of 3" is never ambiguous
  const viewerItems: ViewerItem[] = slots
    .filter((s) => byKey[s.key])
    .map((s, _, xs) => {
      const same = xs.filter((x) => x.label === s.label);
      return { img: byKey[s.key], label: same.length > 1 ? `${s.label} ${same.indexOf(s) + 1}` : s.label };
    });
  const take = it.regen?.title ?? 0;
  const t = titlesFor(p, it.index, take, kitOf(flow.brandOf(id)).name);
  const d = descriptionsFor(p, take);
  const copyDone = a.text === 2;
  // The seller's own words win over generated ones; Amazon's issues are marked on whatever is there.
  const rawTitle = it.copy?.title ?? (copyDone ? t.after : t.before);
  const description = it.copy?.description ?? (copyDone ? d.after : d.before);
  const title = titleWithIssues(id, rawTitle, it.resolved);
  const copyOrigin = (field: "title" | "description" | "bullets"): CopyOrigin =>
    it.edits?.[field] === "edited by you" && it.copy?.[field] ? "you" : copyDone ? (it.expert.includes("title") ? "pro" : "ai") : "amazon";
  const issues = issuesFor(id);
  const rejected = it.status === "error";
  /** Flagged words for one issue, while Amazon's rejection is open and that issue isn't fixed yet. */
  const flagOf = (kind: string) => {
    const i = issues.find((x) => x.kind === kind);
    return rejected && i && !it.resolved?.[i.id] ? i : undefined;
  };
  // The seller's own bullet points win; otherwise generated ones, with Amazon's flagged claim marked.
  const bullets = it.copy?.bullets ?? bulletsWithIssues(id, copyDone ? bulletsFor(p, it.regen?.title ?? 0) : thinBullets, it.resolved);
  const detail = issues.find((x) => x.kind === "detail");
  const kws = keywordsFor(p);
  const live = flow.liveScore(id);
  const pending = flow.pendingScore(id);
  const locked = ["generating", "publishing"].includes(it.status);
  /** Pro touch in progress: view only until delivery; nothing on it is published until then. */
  const pro = flow.withPro(id);
  const frozen = locked || pro;
  const kit = kitOf(flow.brandOf(id));
  const withExperts = it.designer;

  const run = (f: FixId, tier: Tier = it.tier, then?: () => void) => {
    const cost = creditsFor(a, f, "ai", tier);
    if (flow.shell.state.credits < cost) return notify({ tone: "error", message: "Not enough credits for this fix." });
    // A redo of a below-benchmark part says what it did ("Improve the infographic"), not "Create an infographic" again
    const what = a.loss[f] ? adviceFor(a, f, tier).label : fixes[f].action;
    setBusy(f);
    setTimeout(() => {
      flow.shell.spend(cost);
      doneRef.current = { what, from: flow.pendingScore(id), cost };
      flow.applyFix(id, f, tier);
      setBusy(null);
      then?.();
    }, 1300);
  };

  const openAll = flow.openIssues(id);
  const reach = flow.reachOf(id);
  // On a phone: review and decide. Generating with AI and editing are desk jobs.
  const canFixAll = !frozen && !rejected && !mobile && openAll.length > 0;
  const canPro = !frozen && !rejected && flow.proIssues(id).length + openAll.length > 0;
  let withTeam = a;
  withExperts.forEach((f) => (withTeam = applyAsset(withTeam, f, it.tier)));
  const proAfter = scoreOf(withTeam);

  // Facts outside the score: variations, Amazon's details table and hidden keywords, identifiers and sync.
  // Price, stock and sales live in Insights (header). They inform; they never move the listing score.
  const offer = offerFor(p.name, it.index, p.highInventory);
  const sales = insightsFor(p.name, it.index, scoreOf(flow.startAssets(id)), rawTitle, p.highInventory);
  const ids = idsFor(it.index, it.draft ? it.sku : undefined);
  const editedByYou = Object.values(it.edits ?? {}).includes("edited by you");
  const lastEdit = editedByYou ? "Last edited by you" : it.proDeliveredAt ? "Last edited by Pro touch" : pending !== live || it.status !== "new" ? "Last edited by ListAI" : "No changes since import";
  const syncOrigin =
    it.source === "upload" ? `Created from your photos · ${p.date}` : it.source === "csv" ? `Added by bulk upload · ${p.date}` : it.draft ? `Draft from Seller Central · ${p.date}` : `Synced from Amazon.in · ${p.date}`;
  const unpublished = pending !== live || it.status === "review" || it.status === "approved";

  // Above Approve: what changed and what's left, so Approve and "Fix all" read as two choices, not two competing
  // buttons (2026-12-05). Built from the ListAI fixes not live yet (3+ parts → a count; the rows above say which),
  // plus "your edits" when the seller typed changes.
  const start = flow.startAssets(id);
  const aiDone = [...new Set(it.fixed)].filter((f) => !it.live.includes(f) && !it.expert.includes(f) && f !== "angle" && f !== "video");
  const doneText: Partial<Record<FixId, string>> = {
    retouch: (() => { const n = Math.max(1, 2 - start.retouch); return `retouched ${n} product image${n === 1 ? "" : "s"}`; })(),
    title: start.text === 0 ? "wrote your title and description" : "rewrote your title and description",
    lifestyle: start.lifestyle === 0 ? "added 2 lifestyle images" : start.lifestyle === 1 ? "added a second lifestyle image" : "improved your lifestyle images",
    infographic: start.infographic ? "improved your infographic" : "made an infographic",
    aplus: start.aplus === "none" ? "built your A+ content" : "improved your A+ content",
  };
  const did = aiDone.map((f) => doneText[f]).filter(Boolean) as string[];
  const rest = openAll.length > 0 && !frozen && !rejected ? ", or fix the rest first" : "";
  const reviewNote = did.length
    ? `ListAI ${did.length > 2 ? `fixed ${did.length} parts of this listing` : listOf(did)}${editedByYou ? ", plus your edits" : ""}. Check ${editedByYou ? "everything" : rest ? "them" : "the changes"}, then approve${rest}.`
    : editedByYou
      ? `Includes your edits. Check everything, then approve${rest}.`
      : `Check the changes, then approve${rest}.`;

  // Approve keeps the seller on this listing (no jump to the next one). Where Approve was, the panel then explains
  // that approved listings are published together from Amazon Listing; the toast only confirms.
  const approve = () => {
    flow.approve([id]);
    notify({ tone: "success", message: `${p.name} approved.` });
  };

  // Pro touch from the header: always in view, with what it adds on hover or focus. Desktop only, like ordering.
  const proCta =
    mobile || frozen || rejected ? null : canPro ? (
      <Tooltip side="bottom" content={proTouchTip(reach.pro, pending)}>
        <Button className="pmb-ed__procta" icon={<Gem />} onClick={() => setPkg(true)}>
          Send for Pro touch
        </Button>
      </Tooltip>
    ) : (
      <Tooltip side="bottom" content={it.extras?.order ? `Extras on the way, ready by ${it.extras.order.due}. You can order more once they arrive.` : "Every part is at the benchmark. Extras are more assets from our team for ads, A/B tests and seasons; the score doesn't change."}>
        <Button className="pmb-ed__procta" icon={<Gem />} disabled={!!it.extras?.order} onClick={() => setExtras(true)}>
          Order extras
        </Button>
      </Tooltip>
    );

  // Pro touch status: a full-width strip that belongs to the header and sticks with it, so the seller always knows
  // why editing is paused, what's being revised, or that a delivery waits for review. Title line, then the detail.
  const revising = it.revising?.length ?? 0;
  const endsLabel = flow.revisionOf(id, it.expert[0] ?? "video").endsLabel;
  const status = pro ? (
    <p className="pmb-edstatus" role="status">
      <span>
        <strong className="pmb-edstatus__title">
          <Lock aria-hidden="true" /> With Pro touch until {it.pro?.due}.
        </strong>
        <span>
          Our team is working from this version, so editing is paused.
          {it.status === "approved" ? " Your approved ListAI changes go live together with our team's work, in one publish after delivery." : ""}
        </span>
      </span>
    </p>
  ) : revising > 0 ? (
    // A revision pauses only the part being changed; the strip says which, and that the rest stays editable
    <p className="pmb-edstatus is-rev" role="status">
      <span>
        <strong className="pmb-edstatus__title">
          <Clock aria-hidden="true" /> Revision in progress: {listOf(it.revising!.map((r) => partLabel(r.f)))} · back by {it.revising![0].due}.
        </strong>
        <span>Our team is changing only {revising > 1 ? "these" : "this"}; you can keep editing the rest of the listing.</span>
      </span>
    </p>
  ) : it.proUnreviewed ? (
    // After delivery: what our team made waits for the seller's review, with the free-changes window
    <p className="pmb-edstatus is-done" role="status">
      <span>
        <strong className="pmb-edstatus__title">
          <Gem aria-hidden="true" /> Pro touch delivered.
        </strong>
        <span>Review what our team made, then approve it.{endsLabel ? ` Free changes, 2 per part, until ${endsLabel}.` : ""}</span>
      </span>
    </p>
  ) : null;

  return (
    <div className="pmb-ed">
      <div className="pmb-ed__top" data-toast-below>
        <EditorHeader id={id} cta={proCta} />
        {status}
      </div>

      <div className="pmb-ed__main">
      {rejected && <RejectionPanel id={id} />}
      {it.resubmitted && openedRejected === id && <ResubmittedNote id={id} onNext={(n) => { setOpenedRejected(n); flow.openEditor(n); }} />}
      <div className="pmb-editor__grid">
        {/* Gallery + A+ */}
        {/* No heading: the images explain themselves; the empty slots carry their points */}
        <section className="pmb-block pmb-block--open" aria-label="Images and video">
          {/* Actions for the image in view appear on hover or keyboard focus (always on touch screens).
              Clicking the image (or Enter on it) opens the large viewer: available in every state, it changes nothing. */}
          <div className="pmb-stage pmb-hoverzone">
            {current && (
              // The image itself opens the large viewer (zoom-in cursor); keyboard: Enter or Space
              <div
                className="pmb-stage__open"
                role="button"
                tabIndex={0}
                aria-label="View larger"
                onClick={() => setViewer({ set: "gallery", at: viewerItems.findIndex((v) => v.img.key === current.key) })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setViewer({ set: "gallery", at: viewerItems.findIndex((v) => v.img.key === current.key) });
                  }
                }}
              >
                <ImageTile key={`${current.key}-${it.variant}-${it.regen?.[current.kind === "main" ? "angle" : current.kind] ?? 0}-${it.edits?.[current.key] ?? ""}`} img={current} className="pmb-stage__img" />
              </div>
            )}
            {current && <AssetActions id={id} img={current} frozen={frozen || rejected || mobile} onShow={setActive} />}
            {/* Kept in Dresma but not on Amazon (made and not published yet, or rolled back): said on the image itself (2026-12-08) */}
            {current && notLive(current) && <span className="pmb-notlive">Not on Amazon</span>}
          </div>
          <ul className="pmb-slots">
            {slots.map((s) => {
              const img = byKey[s.key];
              // The recreated infographic's slot only exists with it; the original's slot goes once it's deleted
              if (s.key === "info-new" && !img) return null;
              if (s.key === "info" && !img && remadeInfo && !remadeInfo.original) return null;
              const canGen = !img && !frozen && !mobile && s.fix !== "video" && s.fix !== "angle" && gainOf(a, s.fix) > 0;
              const shooting = !img && s.fix === "angle" && !!it.shoot;
              const canPhoto = !img && !frozen && !rejected && s.fix === "angle";
              const canPro = !img && !frozen && !rejected && !mobile && s.fix === "video" && gainOf(a, "video") > 0;
              const loading = busy === s.fix && !img;
              return (
                <li key={s.key} className="pmb-hoverzone">
                  {img ? (
                    <button
                      className={cx("pmb-slot is-filled", active === s.key && "is-active")}
                      onClick={() => setActive(s.key)}
                      aria-label={`Show ${s.label}${originOf(img, it.expert) === "amazon" ? "" : `, ${slotOrigin[originOf(img, it.expert)]}`}${notLive(img) ? ", not on Amazon" : ""}`}
                    >
                      <ImageTile img={img} />
                      {notLive(img) && <span className="pmb-slot__notlive" title="Not on Amazon" aria-hidden="true" />}
                      {originOf(img, it.expert) !== "amazon" && (
                        <span className="pmb-slot__origin pmb-reveal" title={slotOrigin[originOf(img, it.expert)]} aria-hidden="true">
                          {it.revising?.some((r) => r.f === s.fix) ? <Clock /> : originOf(img, it.expert) === "ai" ? <ListAIIcon /> : originOf(img, it.expert) === "pro" ? <Gem /> : <Camera />}
                        </span>
                      )}
                    </button>
                  ) : loading ? (
                    <span className="pmb-slot is-loading">
                      <Spinner size={16} />
                    </span>
                  ) : withExperts.includes(s.fix) ? (
                    <span className="pmb-slot is-expert" title="With Pro touch">
                      <Clock aria-hidden="true" />
                      <span>48h</span>
                    </span>
                  ) : canPro ? (
                    <button className="pmb-slot is-pro" onClick={() => setPkg("video")} aria-label={`Video, ${s.pts} points, made by our team with Pro touch`}>
                      <Gem aria-hidden="true" />
                      <span>{s.pts}</span>
                    </button>
                  ) : shooting ? (
                    <button className="pmb-slot is-shoot" onClick={() => setPhotos(true)} aria-label={`${s.label}: waiting for photos from Do My Shoot`}>
                      <Smartphone aria-hidden="true" />
                      <span>In app</span>
                    </button>
                  ) : canPhoto ? (
                    <button className="pmb-slot is-pro" onClick={() => setPhotos(true)} aria-label={`${s.label}: add your photo, ${s.pts} points`}>
                      <Upload aria-hidden="true" />
                      <span>{s.pts}</span>
                    </button>
                  ) : frozen ? (
                    <span className="pmb-slot is-empty" aria-label={`${s.label}, empty`} />
                  ) : mobile && gainOf(a, s.fix) > 0 ? (
                    <span className="pmb-slot is-empty" aria-label={`${s.label}, empty, ${s.pts} points`}>
                      <span>{s.pts}</span>
                    </span>
                  ) : canGen ? (
                    <button className="pmb-slot is-gen" onClick={() => run(s.fix, it.tier, () => setActive(s.key))} aria-label={`Generate ${s.label}, ${s.pts} points`}>
                      <Plus aria-hidden="true" />
                      <span>{s.pts}</span>
                    </button>
                  ) : (
                    <button className="pmb-slot" onClick={() => notify({ message: "Uploading your own images isn't part of this prototype." })}>
                      <Upload aria-hidden="true" />
                      <span>Upload</span>
                    </button>
                  )}
                  <span className="pmb-slot__label">{s.label}</span>
                </li>
              );
            })}
          </ul>

          {/* A+ (Basic / Premium choice, with points and credits) */}
          <div className="pmb-aplusbox">
            <div className="pmb-aplusbox__head">
              <p className="pm-title-sm">A+ content</p>
              <span className="pm-pro">Pro</span>
            </div>
            {a.aplus !== "none" ? (
              <>
                <p className="pm-caption">{a.aplus === "premium" ? "Premium A+ · up to 7 modules · 25 pts" : "Basic A+ · up to 5 modules · 20 pts"}</p>
                {/* A recreated A+ next to its original: Amazon shows one A+, so the seller compares and keeps one */}
                {remadeA?.original && (
                  <>
                    <Segmented<"new" | "original">
                      label="A+ version"
                      value={aplusView}
                      onChange={setAplusView}
                      options={[
                        { value: "new", label: "New · ListAI" },
                        { value: "original", label: "Original" },
                      ]}
                    />
                    <p className="pm-caption">Amazon shows one A+ per listing: the new one replaces your original when you publish. To keep the original, delete the new version.</p>
                  </>
                )}
                {/* Like the main image: only the "…" menu, top-right inside the artwork (on hover); clicking any A+ image opens the viewer */}
                <div className="pmb-aplusprev pmb-hoverzone">
                  {/* Each A+ image opens the large viewer too (banner + modules), as does "View larger" */}
                  <APlusPreview
                    key={aplusShowsNew ? "new" : "original"}
                    name={p.name}
                    brand={kit.name}
                    variant={it.index + it.variant + (it.regen?.aplus ?? 0)}
                    onOpen={(i) => setViewer({ set: "aplus", at: i })}
                    copy={aplusShowsNew || aplusAi ? (savedAplusText(id) ?? (aplusShowsNew ? aplusTextFor(p.name) : undefined)) : undefined}
                    flip={aplusShowsNew ? (1 + (it.regen?.aplus ?? 0)) % 2 === 1 : aplusAi && (it.regen?.aplus ?? 0) % 2 === 1}
                  />
                  <APlusActions id={id} frozen={frozen || rejected || mobile} view={aplusView} onView={setAplusView} />
                </div>
                {a.aplus === "basic" && !frozen && !rejected && !mobile && (
                  <Button size="sm" icon={<Gem />} onClick={() => setPkg("aplus")}>
                    Upgrade to Premium · +5 · Pro touch
                  </Button>
                )}
              </>
            ) : withExperts.includes("aplus") ? (
              <p className="pm-caption pm-inline-icon">
                <Clock aria-hidden="true" /> With Pro touch
              </p>
            ) : (
              <div className="pmb-aplusbox__opts">
                {(["basic", "premium"] as Tier[]).map((tier) => (
                  <button
                    key={tier}
                    className={cx("pmb-aplusbox__opt", tier === "premium" && "is-pro")}
                    disabled={frozen || rejected || !!busy || mobile}
                    onClick={() => (tier === "basic" ? run("aplus", "basic") : setPkg("aplus"))}
                  >
                    <span className="pm-title-sm pmb-aplusbox__name">
                      {tier === "premium" && <Gem aria-hidden="true" className="pmb-aplusbox__gem" />}
                      {tier === "basic" ? "Basic A+" : "Premium A+"}
                    </span>
                    <span className="pm-caption">{tier === "basic" ? "Up to 5 modules · made by ListAI" : "Up to 7 modules · made by our team"}</span>
                    <span className="pmb-aplusbox__meta">
                      <span className="pmb-ai-text">+{tier === "basic" ? 20 : 25}</span> · {tier === "basic" ? "Free" : `Pro touch · ${aplusCredits.premium.designer} cr`}
                    </span>
                  </button>
                ))}
                {busy === "aplus" && (
                  <p className="pm-caption pm-inline-icon">
                    <Spinner size={13} /> Building modules…
                  </p>
                )}
              </div>
            )}
          </div>

        </section>

        {/* Content + preview */}
        <section className="pmb-block pmb-block--open">
          {/* The content leads; the Amazon preview is a quiet switch at the top right, not tabs */}
          <PreviewSwitch on={tab === "preview"} onChange={(on) => setTab(on ? "preview" : "content")} />
          {/* How the product is identified: view-only, so one small line under the switch, in both views */}
          <Identifiers sku={ids.sku} ean={ids.ean} />

          {tab === "content" ? (
            <div className="pmb-content">
              {mobile && !frozen && !rejected && (
                <DesktopNote
                  compact
                  title="Improve and edit on your computer"
                  text="Creating with ListAI and editing images, copy, keywords or the category needs a bigger screen. Here you can check scores, review, approve, shoot photos and publish."
                />
              )}
              <CategoryField id={id} locked={frozen || rejected || mobile} />
              <VariationsField v={variationsFor(p.name, it.index)} />

              <CopyField id={id} field="title" label="Product title" text={rawTitle} origin={copyOrigin("title")} keywords={kws} max={200} locked={frozen || rejected || !!busy || mobile} meta={`${title.length}/200`}>
                <p id="issue-title" className={cx("pmb-field__value", busy === "title" && "is-busy", flagOf("title") && "is-flagged")}>
                  {flagOf("title") ? <Flagged text={title} phrase={flagOf("title")!.phrase!} /> : copyDone ? highlight(title, kws) : title}
                </p>
                <KeywordChips id={id} title={rawTitle} keywords={kws} locked={frozen || rejected || !!busy || mobile} />
              </CopyField>

              <CopyField id={id} field="description" label="Product description" text={description} origin={copyOrigin("description")} keywords={kws} locked={frozen || rejected || !!busy || mobile}>
                <p className={cx("pmb-field__value", busy === "title" && "is-busy")}>{description}</p>
                {!copyDone && !frozen && !rejected && !mobile && (
                  // A text link, not a filled button: the panel's "Fix all" stays the one strong ListAI action
                  <button type="button" className="pmb-link pmb-ai-link" disabled={!!busy} onClick={() => run("title")}>
                    {busy === "title" && <Spinner size={14} />}
                    {busy === "title" ? `Writing in ${kit.name}'s voice…` : `Rewrite title & description · +${gainOf(a, "title")}`}
                  </button>
                )}
              </CopyField>

              <BulletsField id={id} bullets={bullets} origin={copyOrigin("bullets")} keywords={kws} locked={frozen || rejected || !!busy || mobile}>
                <ol className="pmb-bullets">
                  {bullets.map((b, i) => (
                    <li key={b} id={i === 0 ? "issue-claim" : undefined} className={cx(i === 0 && flagOf("claim") && "is-flagged")}>
                      {i === 0 && flagOf("claim") ? <Flagged text={b} phrase={flagOf("claim")!.phrase!} /> : b}
                    </li>
                  ))}
                </ol>
              </BulletsField>

              <ProductDetails id={id} rows={detailsFor(p.name, kit.name, copyDone)} issue={detail} resolved={it.resolved} flagged={!!flagOf("detail")} locked={frozen || rejected || mobile} />
              <SearchTerms id={id} title={rawTitle} copyDone={copyDone} keywords={kws} locked={frozen || rejected || mobile} />
            </div>
          ) : (
            <div>
              <AmazonPreview title={title} img={gallery[0]} count={gallery.length} search={kws.slice(0, 1).join("")} price={offer.price} mrp={offer.mrp} rating={sales.rating} reviews={sales.reviews} />
            </div>
          )}
        </section>

      </div>
      </div>

      {/* Score rail: docked on the right like the app's left navigation, always in view while editing */}
      <aside className="pmb-ed__rail" aria-label="Listing score">
        <div className="pmb-ed__railin">
          {/* ASIN and status first, above the score, as in the quick view: "Needs review" sits in the same panel as Approve */}
          <div className="pmb-rail__status">
            {/* ASIN (SKU for a draft) first, then status: moved here from the header */}
            <span className="pm-caption pmb-rail__asin">{flow.idNode(id)}</span>
            {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status} scheduled={flow.isScheduled(it.id)} />}
            {pro && it.status !== "designer" && <StatusBadge status="designer" />}
          </div>
          <div className="pmb-rail__score">
            <ListingScore value={pending} live={live} reach={canFixAll ? reach.free : undefined}>
              {/* "Live on Amazon" is left to the header's status pill; only a difference from Amazon is worth a line */}
              {pending !== live && (
                <p className="pm-caption">
                  {/* Same words as the quick view (2026-12-08): "On Amazon now: 25 → 77" read as if Amazon already had 77,
                      e.g. right after a roll back. The big number is the score with the changes; this line says what's live. */}
                  {it.draft
                    ? `Started at ${live} · goes on Amazon when you publish`
                    : `Live on Amazon: ${live} · ${flow.isScheduled(it.id) ? "improvements go live at 2:00 AM" : pro ? "improvements publish after delivery" : "improvements waiting to publish"}`}
                </p>
              )}
              {/* Same two lines as the quick view: what ListAI does for free, then other angles and Pro touch */}
              {!frozen && !rejected && <ReachLines value={pending} reach={reach} canFree={openAll.length > 0} />}
              {flash > 0 && (
                <span className="pmb-flash" aria-live="polite">
                  +{flash}
                </span>
              )}
            </ListingScore>
            {/* The publish dialog promises "roll back any listing for 30 days": this is where (2026-12-06) */}
            {flow.canRollBack(id) && (
              <p className="pm-caption pmb-rollback">
                <RotateCcw aria-hidden="true" />
                <span>
                  Published {it.prev!.at}.{" "}
                  <button className="pmb-link" onClick={() => setRollback(true)}>
                    Roll back
                  </button>{" "}
                  until {it.prev!.until}
                </span>
              </p>
            )}
          </div>

          {locked && <p className="pm-caption">This listing is being worked on in a batch, so edits are paused.</p>}
          {mobile && !frozen && !rejected && openAll.length > 0 && (
            <p className="pm-caption">
              Fixing with ListAI works on your computer.
            </p>
          )}
          {pro && it.pro && (
            <div className="pmb-rail__proorder">
              <p className="pm-title-sm pm-inline-icon">
                <Clock aria-hidden="true" /> With Pro touch · ready by {it.pro.due}
              </p>
              <p className="pm-caption">Being made: {listOf(withExperts.filter((f, i, xs) => xs.indexOf(f) === i).map((f) => fixes[f].short))}</p>
              <p className="pm-caption">
                Score after delivery: <Lift from={pending} to={proAfter} />
              </p>
              <button
                className="pmb-link"
                onClick={() => {
                  flow.cancelPro(id, it.pro!.credits);
                  notify({ message: `Pro touch cancelled. ${it.pro!.credits} credits are back in your balance.` });
                }}
              >
                Cancel order · full refund until our team starts
              </button>
            </div>
          )}

          <div className="pmb-rail__parts">
            <div className="pmb-rail__how">
              {mobile ? (
                <button className="pmb-rail__toggle pmb-parts-h" aria-expanded={partsOpen} onClick={() => setPartsOpen((o) => !o)}>
                  Score by part <ChevronDown aria-hidden="true" className={cx(partsOpen && "is-flip-y")} />
                </button>
              ) : (
                <h2 className="pmb-parts-h">Score by part</h2>
              )}
              <HowScoring />
            </div>
            {(!mobile || partsOpen) && <ScoreBreakdown
              a={a}
              compact
              busy={busy ? [busy] : []}
              withPro={withExperts}
              onFix={frozen || rejected || mobile ? undefined : (f) => run(f)}
              onPro={frozen || rejected || mobile ? undefined : (f) => setPkg(f)}
              waiting={{ ...(it.shoot ? { angle: "Waiting for photos from Do My Shoot" } : {}), ...revisionWaits(it.revising) }}
              onPhotos={frozen || rejected ? undefined : () => setPhotos(true)}
              fixLabel="Fix with ListAI"
              // "Fix all" sits under the ListAI parts it covers, as in the quick view (shown with 2+ parts)
              groupActions={{ ai: canFixAll ? { onClick: () => setFixAll(true) } : undefined }}
            />}
          </div>

          {/* Pro touch and extras are ordered from the header; an open extras order or delivered files still show here */}
          <ExtrasStatus id={id} />

          {/* Where the content came from and who changed it last */}
          <SyncLine origin={syncOrigin} edited={lastEdit} unpublished={unpublished} />

          {/* After ListAI's results arrive: accept them here, pinned to the bottom of the panel */}
          {it.status === "review" && (
            <div className="pmb-rail__foot">
              <p className="pm-caption pmb-rail__note">
                {/* ListAI mark only when the line is about ListAI's work; your own edits get a pencil instead */}
                {did.length ? <ListAIIcon className="pmb-rail__noteicon" /> : editedByYou ? <Pencil className="pmb-rail__noteicon is-you" aria-hidden="true" /> : null}
                <span>{reviewNote}</span>
              </p>
              <Button variant="primary" icon={<Check />} onClick={approve}>
                Approve
              </Button>
            </div>
          )}
          {/* Approved: publishing is one batch on purpose (one check before Amazon, one round of updates), done from
              Amazon Listing. No publish button here: the panel only tells the seller where and why */}
          {/* Scheduled: the same panel, but it says when it goes live and that an edit takes it off the schedule */}
          {it.status === "approved" && flow.isScheduled(id) && (
            <div className="pmb-rail__foot pmb-approved" role="status">
              <p className="pmb-approved__title">
                <CalendarClock aria-hidden="true" /> Scheduled · goes live at 2:00 AM
              </p>
              <p className="pm-caption pmb-approved__text">
                Nothing changes on Amazon until then. Edit this listing and it leaves the schedule until you approve it again.
              </p>
            </div>
          )}
          {/* Approved but frozen by Pro touch: says when it can go live instead of pointing to publish (2026-12-06) */}
          {it.status === "approved" && !flow.canPublish(id) && (
            <div className="pmb-rail__foot pmb-approved" role="status">
              <p className="pmb-approved__title">
                <CircleCheck aria-hidden="true" /> Approved · publishes after {pro ? "Pro touch" : "the change comes back"}
              </p>
              <p className="pm-caption pmb-approved__text">
                {pro
                  ? "Your approved changes wait for our team's work, then everything goes live together in one publish."
                  : "Our team is changing one part. When it's back, review it and everything goes live together in one publish."}
              </p>
            </div>
          )}
          {it.status === "approved" && flow.canPublish(id) && !flow.isScheduled(id) && (
            <div className="pmb-rail__foot pmb-approved" role="status">
              <p className="pmb-approved__title">
                <CircleCheck aria-hidden="true" /> Approved · publish from Amazon Listing
              </p>
              <p className="pm-caption pmb-approved__text">
                <span className="pmb-approved__long">
                  All approved listings are published together from Amazon Listing: you check every change in one place, and Amazon updates them all at one time.
                </span>
                <span className="pmb-approved__short">All approved listings go to Amazon together, in one publish.</span>
              </p>
            </div>
          )}
        </div>
      </aside>

      {extras && <ExtrasOrder id={id} onClose={() => setExtras(false)} />}
      {rollback && it.prev && (
        <Modal
          open
          size="sm"
          onClose={() => setRollback(false)}
          title="Roll back this listing?"
          description={p.name}
          footer={
            <>
              <Button onClick={() => setRollback(false)}>Cancel</Button>
              <Button
                variant="primary"
                icon={<RotateCcw />}
                onClick={() => {
                  flow.rollBack(id, p.name);
                  setRollback(false);
                  notify({ message: `${p.name} is back to the version before ${it.prev!.at} on Amazon. Your improvements wait in review.` });
                }}
              >
                Roll back
              </Button>
            </>
          }
        >
          <p className="pm-body">
            Amazon goes back to the version from before {it.prev.at}: score <Lift from={live} to={flow.rollBackScore(id)} />.
          </p>
          <p className="pm-caption pmb-gap-8">
            Nothing is lost. What you published comes back here as changes to review, so you can publish it again whenever you like.
          </p>
        </Modal>
      )}
      {viewer && viewer.at >= 0 && (
        <ImageViewer
          items={viewer.set === "aplus" ? aplusImages(p.name).map((x) => ({ img: x.img, label: x.t })) : viewerItems}
          start={viewer.at}
          onClose={(at) => {
            setViewer(null);
            // The main image follows what you were last looking at in the gallery
            if (viewer.set === "gallery" && viewerItems[at]) setActive(viewerItems[at].img.key);
          }}
        />
      )}
      {fixAll && (
        <FixDrawer
          request={{ ids: [id], fix: "all", title: `Improve ${p.name}` }}
          onClose={() => setFixAll(false)}
        />
      )}
      {photos && <AddPhotos ids={[id]} onClose={() => setPhotos(false)} />}
      {pkg && <CustomPackage id={id} focus={pkg === true ? undefined : pkg} onClose={() => setPkg(false)} onFixFirst={() => setFixAll(true)} />}
    </div>
  );
}

/**
 * Page header, one line: Amazon Listing › listing name (opens the other listings), brand and Pro touch.
 * The ASIN and status sit at the top of the score panel.
 * Approving sits at the bottom of the score panel; publishing stays a single batch on Amazon Listing.
 */
function EditorHeader({ id, cta }: { id: string; cta?: ReactNode }) {
  const flow = useFlow();
  const p = flow.product(id);
  const ids = flow.products.map((x) => x.id);
  const [open, setOpen] = useState(false);
  const [insights, setInsights] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const headRef = useRef<HTMLElement>(null);

  // The score rail sticks just below this header, whatever height it wraps to.
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    // The sticky block is the header plus any Pro touch status strip under it
    const box = el.parentElement?.classList.contains("pmb-ed__top") ? el.parentElement : el;
    const ro = new ResizeObserver(() => box.parentElement?.style.setProperty("--pmb-ed-head", `${box.offsetHeight}px`));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  const back = backLabel[flow.state.back];

  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLButtonElement>("[aria-current=true]")?.focus();
  }, [open]);

  const go = (to: string) => {
    setOpen(false);
    flow.openEditor(to);
  };

  return (
    <header ref={headRef} className="pmb-ed__head">
      <button className="pm-icon-btn pmb-ed__back" aria-label={`Back to ${back}`} onClick={flow.closeEditor}>
        <ArrowLeft aria-hidden="true" />
      </button>

      {/* One line: Amazon Listing › Product name ▾ (the name opens the other listings) */}
      <nav className="pmb-ed__id pmb-crumbs" aria-label="Breadcrumb">
        <button className="pmb-crumbs__link" onClick={flow.closeEditor}>
          {back}
        </button>
        <ChevronRight aria-hidden="true" />
        <div className="pm-anchor pmb-ed__switch">
          <button className="pmb-ed__title" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <h1 className="pm-title-md pmb-ellipsis">{p.name}</h1>
            <ChevronDown aria-hidden="true" />
            <span className="pm-sr-only">Switch listing</span>
          </button>
          <Popover open={open} onClose={() => setOpen(false)} className="pmb-ed__menu">
            <p className="pm-overline">{ids.length} listings</p>
            <ul ref={listRef} role="listbox" aria-label="Listings">
              {ids.map((x) => {
                const xi = flow.state.items[x];
                return (
                  <li key={x} role="option" aria-selected={x === id}>
                    <button className={cx("pmb-ed__opt", x === id && "is-current")} aria-current={x === id} onClick={() => go(x)}>
                      <Thumb size={28} name={flow.product(x).name} />
                      <span className="pmb-ed__optname">
                        <span className="pmb-ellipsis">{flow.product(x).name}</span>
                        <span className="pm-caption">{xi.draft && xi.status === "new" ? "Draft" : flow.isScheduled(xi.id) ? "Scheduled · goes live at 2:00 AM" : xi.status === "approved" && !flow.canPublish(xi.id) ? "Approved · publishes after Pro touch is delivered" : statusText[xi.status]}</span>
                      </span>
                      <span className={cx("pmb-ed__optscore", `pmb-band-${scoreBand(flow.pendingScore(x))}`)}>{flow.pendingScore(x)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Popover>
        </div>
      </nav>

      {/* Brand and Pro touch move as one group (to a second row on narrow screens); Approve sits at the bottom of the score panel */}
      <div className="pmb-ed__end">
        <div className="pmb-ed__meta">
          <BrandField ids={[id]} variant="chip" />
          {/* Insights: sales, price & stock, search, reviews and forecasts, in a side panel (manager's view) */}
          <button type="button" className="pmb-brandchip pmb-insbtn" onClick={() => setInsights(true)} aria-haspopup="dialog">
            <BarChart3 aria-hidden="true" />
            <span className="pmb-insbtn__label">Insights</span>
          </button>
        </div>
        <div className="pmb-ed__cta">{cta}</div>
      </div>
      {insights && <InsightsPanel id={id} onClose={() => setInsights(false)} />}
    </header>
  );
}

/** "Amazon preview" with a small switch: off shows the content to edit, on shows how the listing looks on Amazon.
 *  Clicking the words toggles it too. */
function PreviewSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="pmb-prevswitch">
      <span className="pmb-prevswitch__label" onClick={() => onChange(!on)} aria-hidden="true">
        Amazon preview
      </span>
      <Switch label="Amazon preview" checked={on} onChange={onChange} />
    </div>
  );
}

const statusText: Record<string, string> = {
  new: "On Amazon",
  generating: "Generating",
  review: "Needs review",
  designer: "With Pro touch",
  approved: "Approved · goes live with your next publish",
  publishing: "Publishing",
  live: "Improved · live",
  error: "Rejected by Amazon",
};

/** How the listing appears in Amazon search on a phone. */
function AmazonPreview({ title, img, count, search, price, mrp, rating, reviews }: { title: string; img?: Img; count: number; search: string; price: string; mrp: string; rating: number; reviews: number }) {
  return (
    <div className="pmb-preview">
      <div className="pmb-phone" aria-label="Amazon search result preview">
        <div className="pmb-phone__search">{search}</div>
        <div className="pmb-result">
          {img && <ImageTile img={img} className="pmb-result__img" />}
          <div className="pmb-result__body">
            <p className="pmb-result__sponsored">Sponsored</p>
            <p className="pmb-result__title">{title}</p>
            <p className="pmb-result__stars">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} aria-hidden="true" className={cx(i < Math.round(rating) && "is-full")} />
              ))}{" "}
              <span>{reviews.toLocaleString("en-IN")}</span>
            </p>
            <p className="pmb-result__price">
              <sup>₹</sup>{price.slice(1)} <s>{mrp}</s>
            </p>
            <p className="pmb-result__ship">FREE delivery tomorrow</p>
          </div>
        </div>
        <div className="pmb-result is-ghost" aria-hidden="true">
          <span />
          <div>
            <span />
            <span />
          </div>
        </div>
      </div>
      <p className="pm-caption pmb-preview__note">Shoppers see your main image and the first ~80 characters of the title. {count} images and videos in the gallery.</p>
    </div>
  );
}

/** The words Amazon flagged, marked where they sit on the listing. */
function Flagged({ text, phrase }: { text: string; phrase: string }) {
  const i = text.indexOf(phrase);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="pmb-flag">{phrase}</mark>
      <span className="pm-sr-only"> (flagged by Amazon)</span>
      {text.slice(i + phrase.length)}
    </>
  );
}
