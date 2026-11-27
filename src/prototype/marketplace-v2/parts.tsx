"use client";

import { useState, type ReactNode } from "react";
import { Armchair, Brush, CircleCheck, Clock, Info, LayoutTemplate, PanelsTopLeft, Play, Rotate3d, Sparkles, Tag, TriangleAlert, Type, Video } from "lucide-react";
import { Badge, Button, cx, scoreBand, type Tone } from "../marketplace/components/ui";
import { Modal } from "../marketplace/components/overlay";
import { imagesFor, itemFor, photoFor } from "./catalog";
import { adviceFor, brandKits, CAP, fixes, isPhotoOnly, isProOnly, partScore, parts, type Assets, type Category, type FixId, type Img, type Tier } from "./data";
import { useFlow, type Status } from "./store";
import { useToast } from "../marketplace/components/toast";

export const fixIcon: Record<FixId, typeof Type> = {
  infographic: PanelsTopLeft,
  title: Type,
  video: Video,
  aplus: LayoutTemplate,
  angle: Rotate3d,
  retouch: Brush,
  lifestyle: Armchair,
};

export function FixIcon({ id, className }: { id: FixId; className?: string }) {
  const Icon = fixIcon[id];
  return <Icon className={className} aria-hidden="true" />;
}

/** Small icon chips for what a listing is missing. */
export function IssueChips({ ids: raw, max = 5 }: { ids: FixId[]; max?: number }) {
  // One chip per part: A+ can be both an AI fix (Basic) and a Pro touch upgrade (Premium), but it's one gap
  const ids = [...new Set(raw)];
  if (!ids.length) return <span className="pmb-muted">Nothing missing</span>;
  return (
    <span className="pmb-chips">
      {ids.slice(0, max).map((f) => (
        <span key={f} className="pmb-chip" title={fixes[f].action}>
          <FixIcon id={f} />
          <span className="pm-sr-only">{fixes[f].action}</span>
        </span>
      ))}
    </span>
  );
}

const statusMeta: Record<Status, { label: string; tone: Tone }> = {
  new: { label: "On Amazon", tone: "neutral" },
  generating: { label: "Generating", tone: "ai" },
  review: { label: "Needs review", tone: "warning" },
  designer: { label: "With Pro touch", tone: "ai" },
  approved: { label: "Approved", tone: "success" },
  publishing: { label: "Publishing", tone: "info" },
  live: { label: "Improved · live", tone: "success" },
  error: { label: "Rejected by Amazon", tone: "danger" },
};

export function StatusBadge({ status }: { status: Status }) {
  const m = statusMeta[status];
  return (
    <Badge tone={m.tone} dot>
      {m.label}
    </Badge>
  );
}

/** Score as a number + thin bar; shows the projected score when it differs. */
export function ScoreCell({ value, next }: { value: number; next?: number }) {
  const up = next !== undefined && next > value;
  return (
    <span className="pmb-scorecell">
      <span className={cx("pmb-scorecell__num", `is-${scoreBand(value)}`)}>{value}</span>
      <span className="pmb-scorecell__bar" aria-hidden="true">
        <span className={cx(`is-${scoreBand(value)}`)} style={{ width: `${value}%` }} />
        {up && <span className="is-next" style={{ left: `${value}%`, width: `${next! - value}%` }} />}
      </span>
      {up && <span className="pmb-scorecell__next">→ {next}</span>}
    </span>
  );
}

/** The listing's main photo. `name` picks the product (colour variants share the base photo). */
export function Thumb({ size = 40, name }: { size?: number; name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pmb-thumb" src={photoFor(name)} alt="" width={size} height={size} />
  );
}

/** One gallery image. Real files show as they are; a crop shows a closer view of a real photo; a `made` asset shows as created. */
export function ImageTile({ img, className, children }: { img: Img; className?: string; children?: ReactNode }) {
  const style = img.crop ? { transform: `scale(${img.crop.s})`, transformOrigin: `${img.crop.x}% ${img.crop.y}%` } : undefined;
  return (
    <figure className={cx("pmb-tile", img.generated && "is-new", img.contain && "is-contain", img.made && "is-made", className)}>
      {img.made ? (
        <MadeAsset src={img.src} label={img.made} />
      ) : img.kind === "infographic" && !img.real ? (
        <FeatureCard src={img.src} title={img.title ?? "Product features"} features={img.features ?? []} />
      ) : img.kind === "video" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt="Product video" style={style} />
          <span className="pmb-tile__play" aria-hidden="true">
            <Play />
          </span>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img.src} alt={`${img.kind} image`} className={cx(img.flip && "is-flip")} style={style} />
      )}
      {children}
    </figure>
  );
}

/** An asset the product set doesn't have yet: the product on a soft canvas with a clear "created" label, never a fake photo. */
function MadeAsset({ src, label }: { src: string; label: string }) {
  return (
    <span className="pmb-made">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" />
      <span className="pmb-made__label">
        <Sparkles aria-hidden="true" />
        <span>
          <strong>{label}</strong> created by AI
        </span>
      </span>
    </span>
  );
}

/** An infographic in the same layout as the brand's own feature sheets: product on the left, four features on the right. */
export function FeatureCard({ src, title, features }: { src: string; title: string; features: string[] }) {
  return (
    <span className="pmb-feat" role="img" aria-label={`${title} infographic: ${features.join(", ")}`}>
      <span className="pmb-feat__h">Product features</span>
      <span className="pmb-feat__body">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" />
        <span className="pmb-feat__list">
          {features.slice(0, 4).map((f) => (
            <span key={f} className="pmb-feat__row">
              <span className="pmb-feat__dot">
                <CircleCheck aria-hidden="true" />
              </span>
              {f}
            </span>
          ))}
        </span>
      </span>
      <span className="pmb-feat__foot">{title}</span>
    </span>
  );
}

/** Before → after score pill. */
export function Lift({ from, to }: { from: number; to: number }) {
  return (
    <span className="pmb-lift">
      <span className={`is-${scoreBand(from)}`}>{from}</span>
      <span aria-hidden="true">→</span>
      <span className={`is-${scoreBand(to)}`}>{to}</span>
      <span className="pm-sr-only">
        Score from {from} to {to}
      </span>
    </span>
  );
}

/** A+ content drawn in HTML from the product's own imagery (so it always matches the listing). */
export function APlusPreview({ name, variant = 0 }: { name: string; variant?: number }) {
  const c = itemFor(name);
  const set = imagesFor(c);
  const life = set.lifestyle;
  void variant; // kept so regenerated A+ can vary later
  const cols: { img: Img; t: string; d: string }[] = [
    { img: { key: "a1", kind: "angle", ...set.detail, contain: true }, t: "The details", d: c.features.slice(0, 2).join(" · ") },
    { img: set.features ? { key: "a2", kind: "infographic", src: set.features, real: true, contain: true } : { key: "a2", kind: "infographic", src: set.main, title: c.short, features: c.features }, t: "Why you'll love it", d: c.features.slice(2).join(" · ") },
    { img: { key: "a3", kind: "angle", ...set.size, contain: true }, t: c.kind === "bag" ? "Size & capacity" : "Size & fit", d: c.kind === "bag" ? c.fit : `${c.fit} · ${c.sizes}` },
  ];
  return (
    <div className="pmb-aplusmod" aria-label="A+ content preview">
      <div className="pmb-aplusmod__hero">
        <span className="pmb-aplusmod__banner">
          {/* The banner always uses a full, uncropped photo. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={(life.find((l) => !l.crop && !l.made) ?? life[0]).src} alt="" />
        </span>
        <div>
          <p className="pmb-aplusmod__brand">maayka</p>
          <p className="pmb-aplusmod__h">{c.short}, made for {c.occasion.toLowerCase()}</p>
          <p className="pmb-aplusmod__p">{name}</p>
        </div>
      </div>
      <div className="pmb-aplusmod__cols">
        {cols.map((c) => (
          <div key={c.t}>
            <ImageTile img={c.img} className="pmb-aplusmod__img" />
            <p className="pmb-aplusmod__t">{c.t}</p>
            <p className="pmb-aplusmod__d">{c.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** AI-detected Amazon category, with a nudge when the AI isn't sure. */
export function CategoryTag({ c, confirmed }: { c: Category; confirmed?: boolean }) {
  const unsure = c.confidence < 80 && !confirmed;
  return (
    <span className={cx("pmb-cat-tag", unsure && "is-unsure")} title={confirmed ? "Confirmed by you" : unsure ? "Please confirm the category" : "Detected by AI"}>
      <Sparkles aria-hidden="true" />
      {c.main} › {c.sub}
      {unsure && <span className="pmb-cat-tag__q">Check</span>}
    </span>
  );
}

/* ── The listing score, part by part ───────────────────
   Shown wherever a seller decides what to do next: quick view, product page, review. */

export function ScoreBreakdown({
  a,
  busy,
  onFix,
  fixLabel = "Fix",
  onPro,
  onPhotos,
  withPro,
  waiting,
  compact,
}: {
  a: Assets;
  /** @deprecated AI always builds Basic A+; Premium is Pro touch. Kept so callers don't break. */
  tier?: Tier;
  busy?: FixId[];
  onFix?: (f: FixId) => void;
  fixLabel?: string;
  /** Parts only our team makes (video, Premium A+) offer Pro touch instead of AI. */
  onPro?: (f: FixId) => void;
  /** Product angles come from the seller's own photos (upload or Do My Shoot), never AI. */
  onPhotos?: () => void;
  /** Parts with Pro touch right now. */
  withPro?: FixId[];
  /** Parts waiting on something outside Dresma (e.g. photos from the Do My Shoot app), with the note to show. */
  waiting?: Partial<Record<FixId, string>>;
  compact?: boolean;
}) {
  const total = parts.reduce((t, p) => t + partScore(a, p.id), 0);
  return (
    <div className={cx("pmb-bd", compact && "is-compact")}>
      <ul className="pmb-bd__list">
        {parts.map((p) => {
          const got = partScore(a, p.id);
          const pro = isProOnly(a, p.id);
          const adv = adviceFor(a, p.id, p.id === "aplus" && a.aplus === "basic" ? "premium" : "basic");
          const loss = a.loss[p.id];
          const withTeam = withPro?.includes(p.id);
          const wait = waiting?.[p.id];
          const full = adv.gain <= 0 && !withTeam;
          const working = busy?.includes(p.id);
          const photo = isPhotoOnly(p.id);
          const act = photo ? (onPhotos ? () => onPhotos() : undefined) : pro ? onPro : onFix;
          return (
            <li key={p.id} className={cx("pmb-bd__row", full && "is-full", loss && "is-short")}>
              {/* No icon per part: the name says what it is, and the space goes to the advice */}
              <div className="pmb-bd__main">
                <div className="pmb-bd__top">
                  <span className="pm-title-sm">{p.label}</span>
                  <span className="pmb-bd__pts">
                    <strong>{got}</strong>/{p.max}
                  </span>
                </div>
                {/* No bar per part: parts have different maximums (2 to 25), so equal-looking bars would mislead.
                    The points, what to do and what it adds are enough; the listing's own score keeps its bar. */}
                {loss && (
                  <span className="pmb-bd__why">
                    <TriangleAlert aria-hidden="true" /> Below benchmark: {loss.why}
                  </span>
                )}
                {wait ? (
                  <span className="pmb-bd__adv pm-inline-icon">
                    <Clock aria-hidden="true" /> {wait}
                  </span>
                ) : withTeam ? (
                  <span className="pmb-bd__adv pm-inline-icon">
                    <Clock aria-hidden="true" /> With Pro touch
                  </span>
                ) : !full ? (
                  // One line: the advice truncates with "…" (full text on hover), the points always show
                  <span className="pmb-bd__adv is-line">
                    <span className="pmb-bd__advtext" title={adv.label}>{adv.label}</span>
                    <span className="pmb-ai-text">+{adv.gain}</span>
                    {/* Who does it, only when there's no button already saying so */}
                    {pro && !act && <span className="pmb-bd__protag">· Pro touch</span>}
                    {photo && !act && <span className="pmb-bd__protag">· your photos</span>}
                  </span>
                ) : (
                  !compact && (
                    <span className="pmb-bd__ok">
                      <CircleCheck aria-hidden="true" /> Meets the benchmark
                    </span>
                  )
                )}
              </div>
              {act && !full && !withTeam && !wait && (
                <Button size="sm" variant="secondary" className={cx((pro || photo) && "is-pro")} disabled={working} onClick={() => act(p.id)}>
                  {working ? "Working…" : photo ? "Add photos" : pro ? "Pro touch" : fixLabel}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {!compact && (
        <p className="pm-caption pmb-bd__foot">
          {total > CAP ? `Parts add up to ${total}; the score is capped at ${CAP}.` : `${total} of ${CAP} points. ${CAP} is the benchmark.`}
        </p>
      )}
    </div>
  );
}

/** "How scores work", available from every score. */
export function HowScoring() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="pmb-link pmb-how-link" onClick={() => setOpen(true)}>
        <Info aria-hidden="true" /> How scores work
      </button>
      <Modal open={open} onClose={() => setOpen(false)} size="lg" title="How listing scores work" footer={<Button variant="primary" onClick={() => setOpen(false)}>Got it</Button>}>
        <div className="pmb-howsc">
          <p className="pm-body">
            Every listing is scored out of <strong>{CAP}</strong>, the benchmark. It never reaches 100: there&apos;s always room to improve. Here&apos;s what earns points.
          </p>
          <table className="pmb-howsc__table">
            <thead>
              <tr>
                <th>Part</th>
                <th>How to earn it</th>
                <th>Max</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="pm-inline-icon">
                      <FixIcon id={p.id} /> {p.label}
                    </span>
                  </td>
                  <td>
                    {p.rule}
                    {/* Why the part is worth having: education lives here, not on the action cards */}
                    <span className="pmb-howsc__why">{fixes[p.id].why}</span>
                  </td>
                  <td>{p.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pm-caption">Full points need each asset to meet Amazon&apos;s benchmark (resolution, readability, image rules). When one falls short, the listing&apos;s score shows why. Scores can also change when Amazon updates its content and compliance rules.</p>
        </div>
      </Modal>
    </>
  );
}

/** Flow B's marketplace mark: the same "a" with a smile, drawn to fill its box so it reads at small sizes. */
export function MarketMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="pm-amz pmb-amz-mark">
      <text x="12" y="15" textAnchor="middle" fontSize="21" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
        a
      </text>
      <path d="M3.5 18.6c5.2 3.1 11.8 3.1 17 0" fill="none" stroke="#f39a1e" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18.4 16.9l2.4 1.7-2.8.9" fill="none" stroke="#f39a1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Brand: every listing is tied to one brand ────────────
   No dropdown. The brand is shown as a fixed field; switching it is a deliberate action
   with a warning, because it can change the listing's content entirely. */

export function BrandField({ ids, variant = "field" }: { ids: string[]; variant?: "field" | "chip" | "inline" }) {
  const flow = useFlow();
  const [open, setOpen] = useState(false);
  const brands = [...new Set(ids.map((id) => flow.brandOf(id)))];
  const kit = brandKits.find((k) => k.id === brands[0]) ?? brandKits[0];
  const name = brands.length > 1 ? `${brands.length} brands` : kit.name;
  return (
    <>
      {variant === "chip" ? (
        <button className="pmb-brandchip" onClick={() => setOpen(true)} aria-label={`Associated brand: ${name}. Change`}>
          <Tag aria-hidden="true" /> {name}
        </button>
      ) : (
        <div className={cx("pmb-brandf", variant === "inline" && "is-inline")}>
          <span className="pmb-brandf__label">Associated brand</span>
          <span className="pmb-brandf__box">
            <span className="pmb-brandf__icon">
              <Tag aria-hidden="true" />
            </span>
            <span className="pmb-brandf__name">{name}</span>
            <button className="pmb-brandf__change" onClick={() => setOpen(true)} aria-label={`Change the brand associated with ${ids.length > 1 ? "these listings" : "this listing"}`}>
              Change
            </button>
          </span>
        </div>
      )}
      {open && <BrandChange ids={ids} current={brands.length === 1 ? kit.id : ""} onClose={() => setOpen(false)} />}
    </>
  );
}

function BrandChange({ ids, current, onClose }: { ids: string[]; current: string; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const others = brandKits.filter((k) => k.id !== current);
  const [pick, setPick] = useState(others[0]?.id ?? "");
  const cur = brandKits.find((k) => k.id === current);
  const next = brandKits.find((k) => k.id === pick);
  const one = ids.length === 1;
  const subject = one ? `${flow.product(ids[0])?.name ?? "This listing"} is` : `These ${ids.length} listings are`;
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Change the associated brand?"
      description={cur ? `${subject} tied to ${cur.name}. Everything Dresma creates for ${one ? "it" : "them"} follows that brand's logo, colours and voice. Other listings keep their brand.` : `${subject} tied to more than one brand. Each follows its own brand's logo, colours and voice until you switch them together.`}
      footer={
        <>
          <Button onClick={onClose}>Keep {cur?.name ?? "current brands"}</Button>
          <Button
            variant="primary"
            disabled={!next}
            onClick={() => {
              flow.setListingBrand(ids, pick);
              onClose();
              notify({ message: `${one ? "Listing" : `${ids.length} listings`} now tied to ${next?.name}. New content will follow its brand kit.` });
            }}
          >
            Switch to {next?.name}
          </Button>
        </>
      }
    >
      <div className="pmb-brandwarn" role="note">
        <TriangleAlert aria-hidden="true" />
        <span>
          <span className="pm-title-sm">This can change {one ? "the listing" : "these listings"} entirely</span>
          <ul>
            <li>Titles, bullets and descriptions are rewritten in the new brand&apos;s voice.</li>
            <li>New images, infographics and A+ use the new logo and colours.</li>
            <li>Content you&apos;ve already approved stays until you regenerate it.</li>
          </ul>
        </span>
      </div>
      <fieldset className="pmb-brandpick">
        <legend className="pm-overline">Switch to</legend>
        {others.map((k) => (
          <label key={k.id} className={cx("pmb-brandpick__opt", pick === k.id && "is-active")}>
            <input type="radio" name="brand-pick" checked={pick === k.id} onChange={() => setPick(k.id)} />
            <span className="pmb-brandf__icon">
              <Tag aria-hidden="true" />
            </span>
            <span className="pm-title-sm">{k.name}</span>
          </label>
        ))}
      </fieldset>
    </Modal>
  );
}
