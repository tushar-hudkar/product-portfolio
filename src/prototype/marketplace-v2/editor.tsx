"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Camera, Clock, Gem, Lock, Smartphone, Star, Plus, Upload } from "lucide-react";
import { Button, cx, scoreBand } from "../marketplace/components/ui";
import { Segmented, Spinner } from "../marketplace/components/controls";
import { useToast } from "../marketplace/components/toast";
import { Popover } from "../marketplace/components/overlay";
import { FixDrawer, listOf } from "./fix-drawer";
import { ExtrasOrder, ExtrasStatus } from "./extras";
import { RejectionPanel, ResubmittedNote } from "./rejection";
import { bulletsWithIssues, issuesFor, titleWithIssues } from "./rejections";
import { aplusCredits, kitOf, partLabel, revisionWaits, proTouchWhat, bulletsFor, thinBullets, creditsFor, descriptionsFor, fixes, galleryOf, gainOf, keywordsFor, titlesFor, type FixId, type Img, type Tier } from "./data";
import { applyFix as applyAsset, scoreOf } from "./data";
import { useFlow } from "./store";
import { APlusPreview, BrandField, HowScoring, ListAIIcon, ListingScore, ImageTile, Lift, ScoreBreakdown, StatusBadge, Thumb } from "./parts";
import { highlight } from "./review";
import { CustomPackage } from "./custom-package";
import { AddPhotos } from "./photos";
import { AssetActions, APlusActions, originOf } from "./asset-actions";
import { BulletsField, CopyField, type CopyOrigin } from "./copy-field";
import { KeywordChips } from "./keywords";
import { CategoryField } from "./category";
import { DesktopNote, useIsMobile } from "./mobile";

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
  { key: "video", label: "Video", fix: "video", pts: "+15" },
];

/**
 * The product page: Flow A's layout (gallery + A+ · content · score card + expert help)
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

/**
 * The listing that most needs the seller after this one, in catalogue order:
 * waiting for review, rejected, or on Amazon scoring 70 or below with fixes left.
 */
function useNextUp(id: string) {
  const flow = useFlow();
  const ids = flow.products.map((p) => p.id);
  const at = ids.indexOf(id);
  const order = [...ids.slice(at + 1), ...ids.slice(0, Math.max(0, at))];
  const needs = (x: string) => {
    const st = flow.state.items[x].status;
    return st === "review" || st === "error" || (["new", "live"].includes(st) && flow.openIssues(x).length > 0 && flow.pendingScore(x) <= 70);
  };
  return order.find(needs) ?? null;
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
  const [fixAll, setFixAll] = useState(false);
  const [photos, setPhotos] = useState(false);
  // Phone: a companion view. Review, approve, one-tap AI fixes and photos work here; editing is on desktop.
  const mobile = useIsMobile();
  const [partsOpen, setPartsOpen] = useState(false);
  const [flash, setFlash] = useState(0);
  /** The listing that was rejected when the seller opened it here, so the "accepted" note shows only right after fixing. */
  const [openedRejected, setOpenedRejected] = useState<string | null>(() => (flow.state.items[id]?.status === "error" ? id : null));

  if (!p || !it) return null;
  const was = flow.liveAssets(id);
  const a = flow.pendingAssets(id);
  const gallery: Img[] = galleryOf(a, was, it.index, it.variant, p.name, it.regen);
  const byKey = Object.fromEntries(gallery.map((g) => [g.key, g]));
  const current = byKey[active] ?? gallery[0];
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
  /** Pro touch in progress: view only until delivery (approved changes can still be published). */
  const pro = flow.withPro(id);
  const frozen = locked || pro;
  const kit = kitOf(flow.brandOf(id));
  const withExperts = it.designer;

  const run = (f: FixId, tier: Tier = it.tier, then?: () => void) => {
    const cost = creditsFor(a, f, "ai", tier);
    if (flow.shell.state.credits < cost) return notify({ message: "Not enough credits for this fix." });
    const gain = gainOf(a, f, tier);
    setBusy(f);
    setTimeout(() => {
      flow.shell.spend(cost);
      flow.applyFix(id, f, tier);
      setBusy(null);
      setFlash(gain);
      setTimeout(() => setFlash(0), 1600);
      then?.();
      notify({ message: `${fixes[f].action} done · +${gain} pts · ${cost} cr` });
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

  return (
    <div className="pmb-ed">
      <EditorHeader id={id} />

      <div className="pmb-ed__main">
      {rejected && <RejectionPanel id={id} />}
      {it.resubmitted && openedRejected === id && <ResubmittedNote id={id} onNext={(n) => { setOpenedRejected(n); flow.openEditor(n); }} />}
      {pro && (
        <p className="pmb-prolock" role="status">
          <Lock aria-hidden="true" />
          <span>
            <strong>With Pro touch until {it.pro?.due}.</strong> Our team is working from this version, so editing is paused.
            {it.status === "approved" ? " Your approved changes still go live with your next publish." : ""}
          </span>
        </p>
      )}
      {/* A revision pauses only the part being changed; the banner says which, and that the rest stays editable */}
      {!pro && (it.revising?.length ?? 0) > 0 && (
        <p className="pmb-prolock is-rev" role="status">
          <Clock aria-hidden="true" />
          <span>
            <strong>
              Revision in progress: {listOf(it.revising!.map((r) => partLabel(r.f)))} · back by {it.revising![0].due}.
            </strong>{" "}
            Our team is changing only {it.revising!.length > 1 ? "these" : "this"}; you can keep editing the rest of the listing.
          </span>
        </p>
      )}

      <div className="pmb-editor__grid">
        {/* Gallery + A+ */}
        <section className="pm-card pmb-block">
          <div className="pmb-block__head">
            <div>
              <h2 className="pm-title-md">Images &amp; video</h2>
              <p className="pm-caption">Empty slots show the points they add.</p>
            </div>
          </div>
          {/* Actions for the image in view appear on hover or keyboard focus (always on touch screens). */}
          <div className="pmb-stage pmb-hoverzone">
            {current && <ImageTile key={`${current.key}-${it.variant}-${it.regen?.[current.kind === "main" ? "angle" : current.kind] ?? 0}-${it.edits?.[current.key] ?? ""}`} img={current} className="pmb-stage__img" />}
            {current && <AssetActions id={id} img={current} frozen={frozen || rejected || mobile} />}
          </div>
          <ul className="pmb-slots">
            {slots.map((s) => {
              const img = byKey[s.key];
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
                      aria-label={`Show ${s.label}${originOf(img, it.expert) === "amazon" ? "" : `, ${slotOrigin[originOf(img, it.expert)]}`}`}
                    >
                      <ImageTile img={img} />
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

          {/* A+ (Flow A's Basic / Premium choice, now with points and credits) */}
          <div className="pmb-aplusbox">
            <div className="pmb-aplusbox__head">
              <p className="pm-title-sm">A+ content</p>
              <span className="pm-pro">Pro</span>
            </div>
            {a.aplus !== "none" ? (
              <>
                <p className="pm-caption">{a.aplus === "premium" ? "Premium A+ · up to 7 modules · 25 points" : "Basic A+ · up to 5 modules · 20 points"}</p>
                <div className="pmb-aplusprev pmb-hoverzone">
                  <APlusPreview name={p.name} brand={kit.name} variant={it.index + it.variant + (it.regen?.aplus ?? 0)} />
                  <APlusActions id={id} frozen={frozen || rejected || mobile} />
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
                    <span className="pm-title-sm">{tier === "basic" ? "Basic A+" : "Premium A+"}</span>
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
        <section className="pm-card pmb-block">
          <div className="pmb-block__head">
            <Segmented
              label="Panel"
              value={tab}
              onChange={setTab}
              options={[
                { value: "content", label: "Content" },
                { value: "preview", label: "Amazon preview" },
              ]}
            />
          </div>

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

              <CopyField id={id} field="title" label="Product title" text={rawTitle} origin={copyOrigin("title")} keywords={kws} max={200} locked={frozen || rejected || !!busy || mobile} meta={`${title.length}/200`}>
                <p id="issue-title" className={cx("pmb-field__value", busy === "title" && "is-busy", flagOf("title") && "is-flagged")}>
                  {flagOf("title") ? <Flagged text={title} phrase={flagOf("title")!.phrase!} /> : copyDone ? highlight(title, kws) : title}
                </p>
                <KeywordChips id={id} title={rawTitle} keywords={kws} locked={frozen || rejected || !!busy || mobile} />
              </CopyField>

              <CopyField id={id} field="description" label="Product description" text={description} origin={copyOrigin("description")} keywords={kws} locked={frozen || rejected || !!busy || mobile}>
                <p className={cx("pmb-field__value", busy === "title" && "is-busy")}>{description}</p>
                {!copyDone && !frozen && !rejected && !mobile && (
                  <Button size="sm" variant="ai" icon={busy === "title" ? <Spinner size={14} /> : undefined} disabled={!!busy} onClick={() => run("title")}>
                    {busy === "title" ? `Writing in ${kit.name}'s voice…` : `Rewrite title & description · +${gainOf(a, "title")}`}
                  </Button>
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

              {detail && (
                <div className="pmb-field">
                  <div className="pmb-field__head">
                    <span className="pm-title-sm">Product details</span>
                  </div>
                  <dl className="pmb-details">
                    <div id={`issue-${detail.id}`} className={cx(flagOf("detail") && "is-flagged")}>
                      <dt>{detail.field}</dt>
                      <dd>{it.resolved?.[detail.id]?.value ?? <span className="pmb-missing">Missing · required by Amazon</span>}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          ) : (
            <AmazonPreview title={title} img={gallery[0]} count={gallery.length} search={kws.slice(0, 1).join("")} />
          )}
        </section>

      </div>
      </div>

      {/* Score rail: docked on the right like the app's left navigation, always in view while editing */}
      <aside className="pmb-ed__rail" aria-label="Listing score">
        <div className="pmb-ed__railin">
          <div className="pmb-rail__score">
            <ListingScore value={pending} reach={canFixAll ? reach.free : undefined}>
              {pending !== live ? (
                <p className="pm-caption">
                  On Amazon now: <Lift from={live} to={pending} />
                </p>
              ) : (
                <p className="pm-caption">{it.draft ? "Not on Amazon yet" : "Live on Amazon"}</p>
              )}
              {flash > 0 && (
                <span className="pmb-flash" aria-live="polite">
                  +{flash}
                </span>
              )}
            </ListingScore>
          </div>

          {canFixAll && (
            <div className="pmb-rail__fixall">
              <Button variant="ai" onClick={() => setFixAll(true)}>
                {it.fixed.length ? "Fix the rest with ListAI" : "Fix all with ListAI"}
              </Button>
              <p className="pm-caption">
                {it.fixed.length ? (
                  <>
                    Free · can reach <strong>{reach.free}</strong> · only what&apos;s missing is created, nothing is redone
                  </>
                ) : (
                  <>
                    Free · can reach <strong>{reach.free}</strong> · you review every result
                  </>
                )}
              </p>
              {reach.photos > reach.free && (
                <p className="pm-caption">
                  Product angles come from your own photos. With them, it can reach <strong>{reach.photos}</strong>.
                </p>
              )}
              {it.status === "approved" && <p className="pm-caption">This listing goes back to review so you can check the new changes.</p>}
            </div>
          )}
          {locked && <p className="pm-caption">This listing is being worked on in a batch, so edits are paused.</p>}
          {mobile && !frozen && !rejected && openAll.length > 0 && (
            <p className="pm-caption">
              ListAI can reach <strong>{reach.free}</strong> for free. Improve it on your computer.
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
                <button className="pmb-rail__toggle pm-overline" aria-expanded={partsOpen} onClick={() => setPartsOpen((o) => !o)}>
                  Score by part <ChevronDown aria-hidden="true" className={cx(partsOpen && "is-flip-y")} />
                </button>
              ) : (
                <p className="pm-overline">Score by part</p>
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
            />}
          </div>

          {!pro && !mobile && (
            <div className="pmb-rail__expert">
              <p className="pm-title-sm">
                Pro touch <span className="pm-pro">Pro</span>
              </p>
              <p className="pm-caption">{proTouchWhat}</p>
              {reach.pro > reach.free && (
                <p className="pm-caption">
                  Adds what ListAI can&apos;t: a product video and Premium A+. Can reach <strong>{reach.pro}</strong>.
                </p>
              )}
              {canPro ? (
                <Button icon={<Gem />} onClick={() => setPkg(true)}>
                  Send for Pro touch
                </Button>
              ) : (
                // Nothing left for Pro touch to score: extras add more assets (credits, no score change)
                <Button className="is-pro-out" icon={<Gem />} disabled={!!it.extras?.order} onClick={() => setExtras(true)}>
                  Order extras
                </Button>
              )}
              <ExtrasStatus id={id} />
            </div>
          )}
        </div>
      </aside>

      {extras && <ExtrasOrder id={id} onClose={() => setExtras(false)} />}
      {fixAll && (
        <FixDrawer
          request={{ ids: [id], fix: "all", title: `Improve ${p.name}` }}
          onClose={() => setFixAll(false)}
          onPro={() => {
            setFixAll(false);
            setPkg(true);
          }}
        />
      )}
      {photos && <AddPhotos ids={[id]} onClose={() => setPhotos(false)} />}
      {pkg && <CustomPackage id={id} focus={pkg === true ? undefined : pkg} onClose={() => setPkg(false)} onFixFirst={() => setFixAll(true)} />}
    </div>
  );
}

/**
 * Page header: where you are, which listing, switch listings without going back, and the one next step.
 * Publishing stays a single batch on Amazon Listing; here the seller approves and moves on.
 */
function EditorHeader({ id }: { id: string }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const it = flow.state.items[id];
  const ids = flow.products.map((x) => x.id);
  const at = ids.indexOf(id);
  const next = useNextUp(id);
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const headRef = useRef<HTMLElement>(null);

  // The score rail sticks just below this header, whatever height it wraps to.
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.parentElement?.style.setProperty("--pmb-ed-head", `${el.offsetHeight}px`));
    ro.observe(el);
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

  const approveNext = () => {
    flow.approve([id]);
    if (next) {
      notify({ message: `${p.name} approved. It goes live with your next publish.` });
      go(next);
    } else {
      notify({ message: `${p.name} approved. Nothing else needs you right now: publish from Amazon Listing.` });
      flow.closeEditor();
    }
  };

  const nextButton = next ? (
    <Button iconAfter={<ArrowRight />} onClick={() => go(next)}>
      <span>Next: </span>
      <span className="pmb-ed__nextname">{flow.product(next).name}</span>
    </Button>
  ) : (
    <Button onClick={flow.closeEditor}>Back to {back}</Button>
  );

  return (
    <header ref={headRef} className="pmb-ed__head">
      <button className="pm-icon-btn pmb-ed__back" aria-label={`Back to ${back}`} onClick={flow.closeEditor}>
        <ArrowLeft aria-hidden="true" />
      </button>

      <div className="pmb-ed__id">
        <nav className="pmb-crumbs pm-caption" aria-label="Breadcrumb">
          <button className="pmb-crumbs__link" onClick={flow.closeEditor}>
            {back}
          </button>
          <ChevronRight aria-hidden="true" />
          <span>{flow.idLabel(id)}</span>
        </nav>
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
                        <span className="pm-caption">{xi.draft && xi.status === "new" ? "Draft" : statusText[xi.status]}</span>
                      </span>
                      <span className={cx("pmb-ed__optscore", `pmb-band-${scoreBand(flow.pendingScore(x))}`)}>{flow.pendingScore(x)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Popover>
        </div>
      </div>

      <div className="pmb-ed__pager">
        <button className="pm-icon-btn" aria-label="Previous listing" disabled={at <= 0} onClick={() => go(ids[at - 1])}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <span className="pm-caption">
          {at + 1} of {ids.length}
        </span>
        <button className="pm-icon-btn" aria-label="Next listing" disabled={at >= ids.length - 1} onClick={() => go(ids[at + 1])}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <div className="pmb-ed__meta">
        <BrandField ids={[id]} variant="chip" />
        {it.draft && it.status === "new" ? <span className="pmb-draft">Draft · not on Amazon</span> : <StatusBadge status={it.status} />}
        {flow.withPro(id) && it.status !== "designer" && <StatusBadge status="designer" />}
      </div>

      <div className="pmb-ed__cta">
        {it.status === "review" ? (
          <Button variant="primary" icon={<Check />} onClick={approveNext}>
            {next ? "Approve & next" : "Approve"}
          </Button>
        ) : it.status === "error" || it.status === "generating" || it.status === "publishing" ? null : (
          nextButton
        )}
      </div>
    </header>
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
function AmazonPreview({ title, img, count, search }: { title: string; img?: Img; count: number; search: string }) {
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
              {[0, 1, 2, 3].map((i) => (
                <Star key={i} aria-hidden="true" className="is-full" />
              ))}
              <Star aria-hidden="true" /> <span>1,284</span>
            </p>
            <p className="pmb-result__price">
              <sup>₹</sup>2,499 <s>₹3,999</s>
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
