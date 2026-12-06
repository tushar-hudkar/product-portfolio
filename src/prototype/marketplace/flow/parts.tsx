"use client";

import { useId, useState, type ReactNode } from "react";
import {
  Armchair,
  Gem,
  Brush,
  CalendarClock,
  CircleCheck,
  Clock,
  LayoutTemplate,
  PanelsTopLeft,
  Play,
  Rotate3d,
  Tag,
  TriangleAlert,
  Type,
  Video,
} from "../core/components/icons";
import {
  Badge,
  Button,
  cx,
  scoreBand,
  type Tone,
} from "../core/components/ui";
import { Modal } from "../core/components/overlay";
import { imagesFor, itemFor, photoFor } from "./catalog";
import {
  adviceFor,
  brandKits,
  CAP,
  fixes,
  isPhotoOnly,
  isProOnly,
  nextTier,
  kitOf,
  listingBrands,
  partScore,
  parts,
  titlesFor,
  type Assets,
  type Category,
  type FixId,
  type Img,
  type Tier,
} from "./data";
import { useFlow, type Status } from "./store";
import { useIsMobile } from "./mobile";
import { useToast } from "../core/components/toast";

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

/** The AI's name. Keeps its own casing ("ListAI", not "LISTAI") inside uppercase labels. */
/**
 * ListAI's own mark , inline so it takes the current
 * colour and the same CSS sizing as the other icons. Same geometry as the Figma export: a four-point star
 * drawn with an inside stroke, minus the export's white fill so it works on any background.
 * Sparkles are no longer used anywhere: this mark is the only sign of ListAI.
 */
export function ListAIIcon({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const outer = "M16 8C11.6788 10.0318 10.0318 11.6788 8 16C5.96825 11.6788 4.32117 10.0318 0 8C4.32117 5.96825 5.96825 4.32117 8 0C10.0318 4.32117 11.6788 5.96825 16 8Z";
  const inner = "M13 8C10.2993 9.26984 9.26984 10.2993 8 13C6.73016 10.2993 5.70073 9.26984 3 8C5.70073 6.73016 6.73016 5.70073 8 3C9.26984 5.70073 10.2993 6.73016 13 8Z";
  return (
    // A little padding in the viewBox so it sits at the same optical size as the line icons around it
    <svg className={cx("pmb-lai", className)} width="24" height="24" viewBox="-1.5 -1.5 19 19" fill="none" aria-hidden="true" focusable="false">
      <mask id={`lai-${id}`} fill="white">
        <path d={outer} />
        <path d={inner} />
      </mask>
      <path d={`${outer}${inner}`} stroke="currentColor" strokeWidth="2" mask={`url(#lai-${id})`} />
    </svg>
  );
}

/** The category mark : a square with a smaller square cut out. Inline so it takes the current colour. */
export function CategoryIcon({ className }: { className?: string }) {
  return (
    <svg className={cx("pmb-caticon", className)} width="24" height="24" viewBox="-2 -2 22 22" fill="none" aria-hidden="true" focusable="false">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M18.0001 17.9995C9.99982 17.9995 7.99982 18.0007 0.000549131 17.9995C-0.000182875 11.0007 -0.000183212 8.00073 0.000549131 0C6.99982 0 10.9998 0 18.0001 0.000976458C18.0001 7.00073 17.9998 11.0007 18.0001 17.9995ZM15.9108 15.9123C11.1965 15.9123 10.018 15.913 5.30423 15.9123C5.30379 11.7881 5.30379 10.0203 5.30423 5.3057C9.4287 5.3057 11.7858 5.3057 15.9108 5.30627C15.9108 9.43103 15.9107 11.7881 15.9108 15.9123Z"
      />
    </svg>
  );
}

export function ListAI() {
  return <span className="pmb-brand">ListAI</span>;
}

/** Small icon chips for what a listing is missing. */
export function IssueChips({
  ids: raw,
  max = 5,
}: {
  ids: FixId[];
  max?: number;
}) {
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

export function StatusBadge({ status, scheduled }: { status: Status; scheduled?: boolean }) {
  const m = statusMeta[status];
  // Approved and waiting for tonight's publish (2026-12-06)
  if (status === "approved" && scheduled)
    return (
      <Badge tone="info" icon={<CalendarClock aria-hidden="true" />}>
        Scheduled · 2:00 AM
      </Badge>
    );
  // With Pro touch: our team's work, a neutral badge (purple stays ListAI's)
  if (status === "designer")
    return (
      <span className="pm-badge pmb-badge--pro">
        <span className="pm-badge__dot" aria-hidden="true" />
        {m.label}
      </span>
    );
  // On Amazon: same soft fill as Pro touch (a tint that shows on white and in drawers), its own grey text
  if (status === "new")
    return (
      <span className="pm-badge pmb-badge--onamazon">
        <span className="pm-badge__dot" aria-hidden="true" />
        {m.label}
      </span>
    );
  return (
    <Badge tone={m.tone} dot>
      {m.label}
    </Badge>
  );
}

/**
 * Score as a number + thin bar. Same rule as every score bar (2026-12-06): solid = what's on Amazon now, purple hatch
 * = improvements made in Dresma that aren't live yet. Drawn out of CAP, like the listing score bar.
 */
export function ScoreCell({ value, next }: { value: number; next?: number }) {
  const up = next !== undefined && next > value;
  // Dresma's version is lower than what's live: say where it's heading, in its band colour, not ListAI purple
  const down = next !== undefined && next < value;
  const pct = (n: number) => `${Math.min(100, (n / CAP) * 100)}%`;
  return (
    <span className="pmb-scorecell">
      <span className={cx("pmb-scorecell__num", `is-${scoreBand(value)}`)}>
        {value}
      </span>
      <span className="pmb-scorecell__bar" aria-hidden="true">
        <span
          // Square right end when the purple continues from it, like the listing score bar
          className={cx(`is-${scoreBand(value)}`, up && "is-joined")}
          style={{ width: pct(value) }}
        />
        {up && (
          <span
            className="is-next"
            style={{ left: pct(value), width: `calc(${pct(next!)} - ${pct(value)})` }}
          />
        )}
      </span>
      {up && <span className="pmb-scorecell__next">→ {next}</span>}
      {down && <span className={cx("pmb-scorecell__next", "is-down", `is-${scoreBand(next!)}`)}>→ {next}</span>}
    </span>
  );
}

/**
 * One listing's score as a straight bar: the catalogue score keeps the ring (an average across listings).
 * The bar's full width is the benchmark (CAP), not 100.
 *
 * One rule for every score bar, the same as the listings table (2026-12-06):
 * - solid, in the band colour = what's on Amazon now (`live`); for a draft, where it started
 * - purple hatch = improvements made in Dresma that aren't live yet (approved, scheduled or still to review)
 * - lighter purple hatch = what ListAI can still add for free
 * The number on top is the listing's score in Dresma (what goes live on publish); the caption says what's live.
 * When Dresma's version is lower than Amazon's (images deleted, say), the solid part follows the number on top and a
 * thin tick marks where the listing is on Amazon now, so the bar never disagrees with the number (2026-12-06).
 */
export function ListingScore({
  value,
  live = value,
  reach,
  children,
}: {
  value: number;
  live?: number;
  reach?: number;
  children?: ReactNode;
}) {
  const band = scoreBand(value);
  const pct = (n: number) => `${Math.min(100, (n / CAP) * 100)}%`;
  const waits = value > live;
  const drops = value < live;
  // Up: solid = live, hatch from live to value. Down: solid = value, a tick at live. Reach always starts at value.
  const base = drops ? value : live;
  const top = value;
  const up = reach !== undefined && reach > top;
  const span = (from: number, to: number) => ({ left: pct(from), width: `calc(${pct(to)} - ${pct(from)})` });
  const label = [
    `${value} out of ${CAP}`,
    waits || drops ? `${live} live on Amazon, ${value} once published` : "",
    up ? `ListAI can reach ${reach} for free` : "",
  ].filter(Boolean).join(". ");
  return (
    <div className="pmb-lscore">
      <div className="pmb-lscore__top">
        <span className={cx("pmb-lscore__num", `is-${band}`)}>
          <strong>{value}</strong> / {CAP}
        </span>
        <span className={cx("pm-title-sm", `pmb-band-${band}`)}>
          {band === "low" ? "Low" : band === "mid" ? "Medium" : "High"} listing
          score
        </span>
      </div>
      <span className="pmb-lscore__bar" role="img" aria-label={label}>
        <span
          // Square right end when purple continues from it, so the two meet in a straight join
          className={cx("pmb-lscore__fill", `is-${scoreBand(base)}`, (waits || up) && "is-joined")}
          style={{ width: pct(base) }}
        />
        {waits && <span className={cx("pmb-lscore__wait", up && "is-joined")} style={span(live, value)} />}
        {up && <span className="pmb-lscore__reach" style={span(top, reach!)} />}
        {drops && <span className="pmb-lscore__mark" style={{ left: `calc(${pct(live)} - 1px)` }} />}
      </span>
      {children}
    </div>
  );
}

/**
 * A control that only exists because this is a prototype (it fast-forwards time or stands in for our team or a phone).
 * It never looks like a product action: dashed outline, no fill, a play icon, so nobody mistakes it for a CTA a
 * seller would see (2026-12-06; the "Prototype" tag was removed at the user's request).
 */
export function SimButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="pmb-sim" onClick={onClick}>
      <Play aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}

/** The listing's main photo. `name` picks the product (colour variants share the base photo). */
export function Thumb({ size = 40, name }: { size?: number; name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="pmb-thumb"
      src={photoFor(name)}
      alt=""
      width={size}
      height={size}
    />
  );
}

/** One gallery image. Real files show as they are; a crop shows a closer view of a real photo; a `made` asset shows as created. */
export function ImageTile({
  img,
  className,
  children,
}: {
  img: Img;
  className?: string;
  children?: ReactNode;
}) {
  const style = img.crop
    ? {
        transform: `scale(${img.crop.s})`,
        transformOrigin: `${img.crop.x}% ${img.crop.y}%`,
      }
    : undefined;
  return (
    <figure
      className={cx(
        "pmb-tile",
        img.contain && "is-contain",
        img.kind === "infographic" && "is-info",
        img.made && "is-made",
        className,
      )}
    >
      {img.made ? (
        <MadeAsset src={img.src} label={img.made} />
      ) : img.kind === "infographic" && !img.real ? (
        <FeatureCard
          src={img.src}
          title={img.title ?? "Product features"}
          features={img.features ?? []}
          copy={img.copy}
          flip={(img.layout ?? 0) % 2 === 1}
        />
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
        <img
          src={img.src}
          alt={`${img.kind} image`}
          className={cx(img.flip && "is-flip")}
          style={style}
        />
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
        <ListAIIcon />
        <span>
          <strong>{label}</strong> created by ListAI
        </span>
      </span>
    </span>
  );
}

/**
 * An infographic in the same layout as the brand's own feature sheets: product on one side, features on the other.
 * With `copy` it shows exactly those words (a headline and callouts, each with an optional line), which is how a
 * ListAI infographic re-renders after "Edit text". `flip` puts the product on the right (a regenerated design).
 */
export function FeatureCard({
  src,
  title,
  features,
  copy,
  flip,
}: {
  src: string;
  title: string;
  features: string[];
  copy?: { headline: string; callouts: { title: string; line: string }[] };
  flip?: boolean;
}) {
  const rows = copy ? copy.callouts.slice(0, 6) : features.slice(0, 4).map((f) => ({ title: f, line: "" }));
  return (
    <span
      className={cx("pmb-feat", copy && "has-copy", flip && "is-swap", rows.length > 4 && "is-dense")}
      role="img"
      aria-label={`${copy?.headline ?? title} infographic: ${rows.map((r) => (r.line ? `${r.title}, ${r.line}` : r.title)).join("; ")}`}
    >
      <span className="pmb-feat__h">{copy?.headline ?? "Product features"}</span>
      <span className="pmb-feat__body">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" />
        <span className="pmb-feat__list">
          {rows.map((r) => (
            <span key={r.title} className="pmb-feat__row">
              <span className="pmb-feat__dot">
                <CircleCheck aria-hidden="true" />
              </span>
              <span className="pmb-feat__txt">
                <span className="pmb-feat__t">{r.title}</span>
                {r.line && <span className="pmb-feat__l">{r.line}</span>}
              </span>
            </span>
          ))}
        </span>
      </span>
      {!copy && <span className="pmb-feat__foot">{title}</span>}
    </span>
  );
}

/**
 * Under a listing's score bar: how far each route can take it, in two lines.
 * First what ListAI does for free, then what other product angles and Pro touch add.
 * Shared by the quick view and the product page so both say the same thing.
 */
export function ReachLines({ value, reach, canFree }: { value: number; reach: { free: number; photos: number; pro: number }; canFree: boolean }) {
  if (canFree)
    return (
      <div className="pmb-lscore__lines">
        <p className="pm-caption">
          ListAI can reach <Lift from={value} to={reach.free} ai /> for free
        </p>
        {(reach.photos > reach.free || reach.pro > reach.photos) && (
          <p className="pm-caption">
            {[reach.photos > reach.free && `With other product angles ${reach.photos}`, reach.pro > reach.photos && `Pro touch ${reach.pro}`].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    );
  if (reach.pro > value)
    return (
      <div className="pmb-lscore__lines">
        <p className="pm-caption">ListAI has done all it can for free.</p>
        <p className="pm-caption">
          {[reach.photos > value && `With other product angles ${reach.photos}`, reach.pro > reach.photos && `Pro touch can reach ${reach.pro}`].filter(Boolean).join(" · ")}
        </p>
      </div>
    );
  return <p className="pm-caption">Nothing left to improve right now.</p>;
}

/** Before → after score pill. */
/** Score change. `ai` marks a score ListAI can still reach (not yet done): the target takes ListAI purple,
 *  like the hatched reach on the score bars, instead of its band colour. */
export function Lift({ from, to, ai = false }: { from: number; to: number; ai?: boolean }) {
  return (
    <span className="pmb-lift">
      <span className={`is-${scoreBand(from)}`}>{from}</span>
      <span aria-hidden="true">→</span>
      <span className={ai ? "pmb-ai-text" : `is-${scoreBand(to)}`}>{to}</span>
      <span className="pm-sr-only">
        Score from {from} to {to}
      </span>
    </span>
  );
}

/** A+ content drawn in HTML from the product's own imagery (so it always matches the listing). */
/** The images in the A+ preview, in reading order: the banner photo, then the three modules. Also feeds the large viewer. */
export function aplusImages(name: string): { img: Img; t: string; d: string }[] {
  const c = itemFor(name);
  const set = imagesFor(c);
  const life = set.lifestyle;
  return [
    {
      // The banner always uses a full, uncropped photo.
      img: { key: "a0", kind: "lifestyle", src: (life.find((l) => !l.crop && !l.made) ?? life[0]).src },
      t: "Banner",
      d: "",
    },
    {
      img: { key: "a1", kind: "angle", ...set.detail, contain: true },
      t: "The details",
      d: c.features.slice(0, 2).join(" · "),
    },
    {
      img: set.features
        ? {
            key: "a2",
            kind: "infographic",
            src: set.features,
            real: true,
            contain: true,
          }
        : {
            key: "a2",
            kind: "infographic",
            src: set.main,
            title: c.short,
            features: c.features,
          },
      t: "Why you'll love it",
      d: c.features.slice(2).join(" · "),
    },
    {
      img: { key: "a3", kind: "angle", ...set.size, contain: true },
      t: c.kind === "bag" ? "Size & capacity" : "Size & fit",
      d: c.kind === "bag" ? c.fit : `${c.fit} · ${c.sizes}`,
    },
  ];
}

export function APlusPreview({
  name,
  brand = "Maayka",
  variant = 0,
  onOpen,
  copy,
  flip,
}: {
  name: string;
  brand?: string;
  variant?: number;
  /** Opens the large viewer at this image (0 = banner, 1–3 = modules). Without it the images aren't clickable. */
  onOpen?: (index: number) => void;
  /** Exact words (typed by the seller, or read from their original A+). */
  copy?: { headline: string; modules: { t: string; d: string }[] };
  /** A recreated layout: the banner on the right. */
  flip?: boolean;
}) {
  const c = itemFor(name);
  void variant; // kept so regenerated A+ can vary later
  const [banner, ...cols] = aplusImages(name);
  // Clickable and keyboard-reachable (Enter / Space) when the viewer is available
  const all = [banner, ...cols];
  const open = (i: number) =>
    onOpen
      ? {
          onClick: () => onOpen(i),
          onKeyDown: (e: { key: string; preventDefault: () => void }) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(i); }
          },
          role: "button",
          tabIndex: 0,
          "aria-label": `View ${all[i].t} larger`,
          className: "pmb-aplusmod__open",
        }
      : {};
  return (
    <div className={cx("pmb-aplusmod", flip && "is-swap")} aria-label="A+ content preview">
      <div className="pmb-aplusmod__hero">
        <span {...open(0)} className={cx("pmb-aplusmod__banner", onOpen && "pmb-aplusmod__open")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner.img.src} alt="" />
        </span>
        <div>
          <p className="pmb-aplusmod__brand">{brand.toLowerCase()}</p>
          <p className="pmb-aplusmod__h">
            {copy?.headline ?? `${c.short}, made for ${c.occasion.toLowerCase()}`}
          </p>
          <p className="pmb-aplusmod__p">{name}</p>
        </div>
      </div>
      <div className="pmb-aplusmod__cols">
        {cols.map((c, i) => (
          <div key={c.t}>
            <div {...open(i + 1)}>
              <ImageTile img={c.img} className="pmb-aplusmod__img" />
            </div>
            <p className="pmb-aplusmod__t">{copy?.modules[i]?.t ?? c.t}</p>
            <p className="pmb-aplusmod__d">{copy?.modules[i]?.d ?? c.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** AI-detected Amazon category, with a nudge when the AI isn't sure. */
export function CategoryTag({
  c,
  confirmed,
  plain,
}: {
  c: Category;
  confirmed?: boolean;
  /** No native title tooltip (when a custom tooltip wraps it). */
  plain?: boolean;
}) {
  const unsure = c.confidence < 80 && !confirmed;
  return (
    <span
      className={cx("pmb-cat-tag", unsure && "is-unsure")}
      title={
        plain
          ? undefined
          : confirmed
            ? "Confirmed by you"
            : unsure
              ? "Please confirm the category"
              : "Detected by ListAI"
      }
    >
      {/* The user's own category mark; the ListAI mark is kept for ListAI only */}
      <CategoryIcon />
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
  groupActions,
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
  /** One action per group, shown in the group's header so it reads as "for these parts" (quick view). */
  groupActions?: Partial<Record<"ai" | "pro", { label?: string; onClick: () => void }>>;
}) {
  const total = parts.reduce((t, p) => t + partScore(a, p.id), 0);
  // Grouped by who does the work, the same split as ListAI recommendations: ListAI (free), your photos, Pro touch.
  // Parts already at the benchmark go last.
  type Group = "ai" | "photos" | "pro" | "done";
  const groupOf = (f: FixId): Group => {
    const withTeam = withPro?.includes(f);
    if (
      adviceFor(
        a,
        f,
        nextTier(a, f),
      ).gain <= 0 &&
      !withTeam
    )
      return "done";
    if (isPhotoOnly(f)) return "photos";
    if (withTeam || isProOnly(a, f)) return "pro";
    return "ai";
  };
  const groups: { id: Group; label: ReactNode }[] = [
    {
      id: "ai",
      label: (
        <>
          <ListAI /> · free
        </>
      ),
    },
    { id: "pro", label: "Pro touch · made by our team" },
    { id: "photos", label: "Other product angles" },
    { id: "done", label: "Meets the benchmark" },
  ];
  const row = (p: (typeof parts)[number]) => {
    const got = partScore(a, p.id);
    const pro = isProOnly(a, p.id);
    const adv = adviceFor(
      a,
      p.id,
      nextTier(a, p.id),
    );
    const loss = a.loss[p.id];
    const withTeam = withPro?.includes(p.id);
    const wait = waiting?.[p.id];
    const full = adv.gain <= 0 && !withTeam;
    const working = busy?.includes(p.id);
    const photo = isPhotoOnly(p.id);
    const act = photo
      ? onPhotos
        ? () => onPhotos()
        : undefined
      : pro
        ? onPro
        : onFix;
    return (
      <li
        key={p.id}
        className={cx("pmb-bd__row", full && "is-full", loss && "is-short")}
      >
        {/* No icon per part: the name says what it is, and the space goes to the advice */}
        <div className="pmb-bd__main">
          <div className="pmb-bd__top">
            <span className="pm-title-sm">
              {full && <CircleCheck aria-hidden="true" className="pmb-bd__tick" />}
              {p.label}
            </span>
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
              <span className="pmb-bd__advtext" title={adv.label}>
                {adv.label}
              </span>
              {/* Gains take their group's colour: purple ListAI, ink for Pro touch and other product angles */}
              <span className={pro ? "pmb-pro-text" : photo ? "pmb-gain-plain" : "pmb-ai-text"}>+{adv.gain}</span>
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
          <Button
            size="sm"
            variant="secondary"
            className={pro ? "is-pro" : photo ? "is-photo" : "is-ai"}
            disabled={working}
            onClick={() => act(p.id)}
          >
            {working
              ? "Working…"
              : photo
                ? "Add photos"
                : pro
                  ? "Pro touch"
                  : fixLabel}
          </Button>
        )}
      </li>
    );
  };
  return (
    <div className={cx("pmb-bd", compact && "is-compact")}>
      {groups.map((g) => {
        const list = parts.filter((p) => groupOf(p.id) === g.id);
        // Premium A+ is a Pro touch alternative to ListAI's Basic A+: offered side by side while there's no A+ yet
        const premiumAlt = g.id === "pro" && !!onPro && a.aplus === "none" && !withPro?.includes("aplus");
        const premiumGain = premiumAlt ? Math.max(0, adviceFor(a, "aplus", "premium").gain) : 0;
        if (!list.length && !premiumAlt) return null;
        // What the group adds, and the parts that can still be started (not with our team, not waiting on photos)
        const gainOfPart = (f: FixId) => Math.max(0, adviceFor(a, f, nextTier(a, f)).gain);
        const open = list.filter((p) => gainOfPart(p.id) > 0 && !withPro?.includes(p.id) && !waiting?.[p.id]);
        const n = open.length + (premiumAlt ? 1 : 0);
        const sum = open.reduce((t, p) => t + gainOfPart(p.id), 0) + premiumGain;
        const ga = g.id === "ai" || g.id === "pro" ? groupActions?.[g.id] : undefined;
        return (
          <div key={g.id} className={cx("pmb-bd__group", `is-${g.id}`)}>
            {/* The group says who does it, so rows no longer need "· Pro touch" / "· your photos" tags */}
            <div className={cx("pmb-bd__gh", g.id === "pro" && "is-pro")}>
              <span>
                {g.label}
                {g.id !== "done" && sum > 0 && <span className={cx("pmb-bd__ghsum", g.id === "ai" && "pmb-ai-text")}> · +{sum}</span>}
              </span>
            </div>
            <ul className="pmb-bd__list">
              {list.map(row)}
              {premiumAlt && (
                <li className="pmb-bd__row">
                  <div className="pmb-bd__main">
                    <div className="pmb-bd__top">
                      <span className="pm-title-sm">A+ content (Premium)</span>
                      <span className="pmb-bd__pts">
                        <strong>0</strong>/25
                      </span>
                    </div>
                    <span className="pmb-bd__adv is-line">
                      <span className="pmb-bd__advtext" title="Premium A+ instead of Basic, made by our team">
                        Instead of Basic, made by our team
                      </span>
                      <span className="pmb-pro-text">+{premiumGain}</span>
                    </span>
                  </div>
                  <Button size="sm" variant="secondary" className="is-pro" onClick={() => onPro!("aplus")}>
                    Pro touch
                  </Button>
                </li>
              )}
            </ul>
            {/* The group's action follows the parts it covers, full width, saying what it does.
                Only with 2+ parts: with one, the row's own button already does it. */}
            {ga && n >= 2 && (
              <Button
                className="pmb-bd__gcta"
                variant={g.id === "ai" ? "ai" : "secondary"}
                icon={g.id === "pro" ? <Gem /> : <ListAIIcon />}
                onClick={ga.onClick}
              >
                {g.id === "ai" ? `Fix all ${n} with ListAI · +${sum}, free` : `Send ${n === 2 ? "both" : `all ${n}`} for Pro touch · +${sum}`}
              </Button>
            )}
          </div>
        );
      })}
      {!compact && (
        <p className="pm-caption pmb-bd__foot">
          {total > CAP
            ? `Parts add up to ${total}; the score is capped at ${CAP}.`
            : `${total} of ${CAP} points. ${CAP} is the benchmark.`}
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
        How scores work
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title="How listing scores work"
        footer={
          <Button variant="primary" onClick={() => setOpen(false)}>
            Got it
          </Button>
        }
      >
        <div className="pmb-howsc">
          <p className="pm-body">
            Every listing is scored out of <strong>{CAP}</strong>, the
            benchmark. It never reaches 100: there&apos;s always room to
            improve. Here&apos;s what earns points.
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
          <p className="pm-caption">
            Full points need each asset to meet Amazon&apos;s benchmark
            (resolution, readability, image rules). When one falls short, the
            listing&apos;s score shows why. Scores can also change when Amazon
            updates its content and compliance rules.
          </p>
        </div>
      </Modal>
    </>
  );
}

/** Flow B's marketplace mark: the same "a" with a smile, drawn to fill its box so it reads at small sizes. */
export function MarketMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="pm-amz pmb-amz-mark"
    >
      <text
        x="12"
        y="15"
        textAnchor="middle"
        fontSize="21"
        fontWeight="700"
        fontFamily="Arial, Helvetica, sans-serif"
        fill="currentColor"
      >
        a
      </text>
      <path
        d="M3.5 18.6c5.2 3.1 11.8 3.1 17 0"
        fill="none"
        stroke="#f39a1e"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18.4 16.9l2.4 1.7-2.8.9"
        fill="none"
        stroke="#f39a1e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ── Brand: every listing is tied to one brand ────────────
   Shown as a fixed field with "Details", not "Change": ListAI links the brand from Amazon and it's
   rarely wrong. Details opens the brand itself; switching lives below it, behind a warning,
   because it can change the listing's content entirely. */

export function BrandField({
  ids,
  variant = "field",
  showHint,
}: {
  ids: string[];
  /** Chip variant: also show the "Check the brand" card (as a full-width line under the chips). */
  showHint?: boolean;
  /** "row": one compact row (label · value · Details) for the quick view's facts block. */
  variant?: "field" | "chip" | "inline" | "row";
}) {
  const flow = useFlow();
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const brands = [...new Set(ids.map((id) => flow.brandOf(id)))];
  const kit = kitOf(brands[0]);
  const name = brands.length > 1 ? `${brands.length} brands` : kit.name;
  // ListAI's doubts about the brand: footwear tied to Maayka Apparel, say. Yellow, because it's "check first".
  const hinted = ids.filter((id) => flow.brandHint(id));
  const one = ids.length === 1;
  const fit = hinted.length ? kitOf(flow.brandHint(hinted[0])!) : null;
  const move = () => {
    hinted.forEach((id) => flow.setListingBrand([id], flow.brandHint(id)!));
    notify({ tone: "success",
      message: one
        ? `Now tied to ${fit?.name}. New content will follow its brand kit.`
        : `${hinted.length} listing${hinted.length > 1 ? "s" : ""} moved to the brand that fits them.`,
    });
  };
  const hint = fit && (
    <div className="pmb-brandhint" role="note">
      <TriangleAlert aria-hidden="true" />
      <div>
        <p className="pm-title-sm">Check the brand</p>
        <p className="pm-caption">
          {one
            ? `This looks like ${fit.noun ?? fit.covers.toLowerCase()}, but it's tied to ${kit.name}. ListAI writes and designs in the tied brand's voice and colours.`
            : `${hinted.length} of these listing${hinted.length > 1 ? "s look" : " looks"} like ${hinted.length > 1 ? "they belong" : "it belongs"} to another brand. ListAI writes and designs in each listing's tied brand.`}
        </p>
        <div className="pmb-brandhint__acts">
          <Button size="sm" onClick={move}>
            {one
              ? `Move to ${fit.name}`
              : `Move ${hinted.length} to the brand that fits`}
          </Button>
          <button className="pmb-link" onClick={() => flow.keepBrand(hinted)}>
            {one ? `Keep ${kit.name}` : "Keep as they are"}
          </button>
        </div>
      </div>
    </div>
  );
  return (
    <>
      {variant === "chip" ? (
        <>
          <button
            className={cx("pmb-brandchip", fit && "is-unsure")}
            onClick={() => setOpen(true)}
            aria-label={`Associated brand: ${name}${fit ? ", ListAI suggests checking it" : ""}. Details`}
          >
            <Tag aria-hidden="true" />
            <span className="pmb-ellipsis">{name}</span>
            {fit && <span className="pmb-cat-tag__q">Check</span>}
          </button>
          {showHint && hint && <div className="pmb-chips__card">{hint}</div>}
        </>
      ) : variant === "row" ? (
        <div className="pmb-brandf is-row">
          <div className="pmb-fact">
            <span className="pmb-fact__label">Brand</span>
            <span className="pmb-fact__value">
              <Tag aria-hidden="true" />
              <span className="pmb-ellipsis">{name}</span>
            </span>
            <button className="pmb-link" onClick={() => setOpen(true)} aria-label={`${name}: brand details`}>
              Details
            </button>
          </div>
          {hint}
        </div>
      ) : (
        <div className={cx("pmb-brandf", variant === "inline" && "is-inline")}>
          <span className="pmb-brandf__label">Associated brand</span>
          {/* Body = the name row plus any check, so a framed field (quick view) can box both together */}
          <div className="pmb-brandf__body">
            <span className="pmb-brandf__box">
              <span className="pmb-brandf__icon">
                <Tag aria-hidden="true" />
              </span>
              <span className="pmb-brandf__name">{name}</span>
              <button
                className="pmb-brandf__change"
                onClick={() => setOpen(true)}
                aria-label={`${name}: brand details`}
              >
                Details
              </button>
            </span>
            {hint}
          </div>
        </div>
      )}
      {open && (
        <BrandDetails
          ids={ids}
          current={brands.length === 1 ? kit.id : ""}
          suggest={fit?.id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/**
 * The brand a listing is tied to: what it sells, how it sounds and looks, and its standing on Amazon.
 * Below it, "Is this the right brand?" with the switch, collapsed unless ListAI has a doubt.
 */
function BrandDetails({
  ids,
  current,
  suggest,
  onClose,
}: {
  ids: string[];
  current: string;
  suggest?: string;
  onClose: () => void;
}) {
  const flow = useFlow();
  const notify = useToast();
  const others = listingBrands.filter((k) => k.id !== current);
  const cur = brandKits.find((k) => k.id === current);
  // Opens on the details; the switch unfolds only when ListAI has a doubt. Never pre-opened for several brands: one click would re-tag them all.
  const [changing, setChanging] = useState(!!suggest);
  const [pick, setPick] = useState(suggest ?? others[0]?.id ?? "");
  const next = brandKits.find((k) => k.id === pick);
  const one = ids.length === 1;
  const pname = flow.product(ids[0])?.name ?? "This listing";
  const count = (k: string) =>
    Object.values(flow.state.items).filter(
      (it) => !it.archived && flow.brandOf(it.id) === k,
    ).length;
  const shown = cur
    ? [cur]
    : [...new Set(ids.map((id) => flow.brandOf(id)))].map(kitOf);
  const it0 = flow.state.items[ids[0]];
  const p0 = flow.product(ids[0]);
  // The title ListAI writes under this brand, without the leading brand name (it sits on the line above, as on Amazon).
  const listing =
    p0 && it0 && cur
      ? {
          name: p0.name,
          title: titlesFor(p0, it0.index, 0, cur.name).after.replace(
            `${cur.name} `,
            "",
          ),
          category: `${it0.category.main} › ${it0.category.sub}`,
        }
      : null;
  // Phone is view-only (like the category): details yes, switching on a computer.
  const mobile = useIsMobile();
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={cur ? cur.name : `${shown.length} brands`}
      description={
        cur
          ? `Associated brand${one ? ` of ${pname}` : ` of these ${ids.length} listings`}.`
          : `These ${ids.length} listings are tied to more than one brand.`
      }
      footer={
        changing && !mobile ? (
          <>
            {/* With a ListAI doubt, Keep is an answer (clears the flag, like the card's Keep); otherwise it just folds the switch away */}
            <Button
              onClick={() => {
                if (suggest) {
                  flow.keepBrand(ids);
                  onClose();
                } else setChanging(false);
              }}
            >
              Keep {cur?.name ?? "current brands"}
            </Button>
            <Button
              variant="primary"
              disabled={!next}
              onClick={() => {
                flow.setListingBrand(ids, pick);
                onClose();
                notify({ tone: "success",
                  message: `${one ? "Listing" : `${ids.length} listings`} now tied to ${next?.name}. New content will follow its brand kit.`,
                });
              }}
            >
              Switch to {next?.name}
            </Button>
          </>
        ) : (
          // Nothing to commit here, so Done is secondary: the popup is for reading.
          <Button onClick={onClose}>Done</Button>
        )
      }
    >
      {/* Facts that let the seller judge the match at a glance: is the brand registered, what it sells, and how this listing reads under it. */}
      {shown.map((k) => {
        const n = count(k.id);
        return (
          <dl key={k.id} className="pmb-brandinfo">
            {!cur && (
              <p className="pm-title-sm pmb-brandinfo__name">{k.name}</p>
            )}
            <div>
              <dt>Brand Registry</dt>
              <dd>
                {n > 0
                  ? "Registered · A+ content can be published"
                  : "Not on Amazon yet"}
              </dd>
            </div>
            <div>
              <dt>Sells</dt>
              <dd>
                {k.covers}
                {n > 0 &&
                  ` · ${n} listing${n > 1 ? "s" : ""} in your catalogue`}
              </dd>
            </div>
          </dl>
        );
      })}
      {one && cur && listing && (
        // How the listing reads under this brand, the way Amazon shows it: brand line above the title.
        <div className="pmb-brandlisting">
          <p className="pm-overline">This listing</p>
          <div className="pmb-brandlisting__card">
            <Thumb size={48} name={listing.name} />
            <div>
              <p className="pmb-brandlisting__brand">{cur.name}</p>
              <p className="pm-body">{listing.title}</p>
              <p className="pm-caption">{listing.category}</p>
            </div>
          </div>
        </div>
      )}

      {/* Routine confirmation: a quiet grey panel. Yellow only when ListAI actually doubts the brand, like the category check. */}
      <section className="pmb-brandq">
        <div
          className={suggest ? "pmb-brandhint" : "pmb-brandask"}
          role={suggest ? "note" : undefined}
        >
          {suggest && <TriangleAlert aria-hidden="true" />}
          <div>
            <p className="pm-title-sm">
              {suggest
                ? "Check the brand"
                : cur
                  ? "Is this the right brand?"
                  : "Are these the right brands?"}
            </p>
            {suggest ? (
              <p className="pm-caption">
                This looks like{" "}
                {kitOf(suggest).noun ?? kitOf(suggest).covers.toLowerCase()}, so{" "}
                {kitOf(suggest).name} may fit better.
                {mobile && " You can change the brand on a computer."}
              </p>
            ) : (
              <p className="pm-caption">
                {cur
                  ? `ListAI writes and designs ${one ? "this listing" : "these listings"} in ${cur.name}'s voice and colours. If ${one ? "it belongs" : "they belong"} to another brand, you can change it ${mobile ? "on a computer" : "here"}.`
                  : `ListAI writes and designs each listing in its own brand's voice and colours. If some belong to another brand, you can change them ${mobile ? "on a computer" : "here"}.`}
              </p>
            )}
            {!mobile && !changing && (
              <button
                className="pmb-link pmb-brandask__go"
                onClick={() => setChanging(true)}
              >
                Change brand
              </button>
            )}
          </div>
        </div>
        {changing && !mobile && (
          <>
            {/* Under a yellow doubt card, the warning goes grey so two yellow boxes don't stack */}
            <div
              className={cx("pmb-brandwarn", suggest && "is-quiet")}
              role="note"
            >
              <TriangleAlert aria-hidden="true" />
              <span>
                <span className="pm-title-sm">
                  This can change {one ? "the listing" : "these listings"}{" "}
                  entirely
                </span>
                <ul>
                  <li>
                    Titles, bullets and descriptions are rewritten in the new
                    brand&apos;s voice.
                  </li>
                  <li>
                    New images, infographics and A+ use the new colours. The
                    Maayka logo and type stay the same.
                  </li>
                  <li>
                    Content you&apos;ve already approved stays until you
                    regenerate it.
                  </li>
                </ul>
              </span>
            </div>
            <fieldset className="pmb-brandpick">
              <legend className="pm-overline">Switch to · Maayka family</legend>
              {others.map((k) => (
                <label
                  key={k.id}
                  className={cx(
                    "pmb-brandpick__opt",
                    pick === k.id && "is-active",
                  )}
                >
                  <input
                    type="radio"
                    name="brand-pick"
                    checked={pick === k.id}
                    onChange={() => setPick(k.id)}
                  />
                  <span className="pmb-brandpick__sw" aria-hidden="true">
                    {k.colors.slice(0, 2).map((c) => (
                      <span key={c} style={{ background: c }} />
                    ))}
                  </span>
                  <span className="pmb-brandpick__text">
                    <span className="pm-title-sm">
                      {k.name}
                      {k.id === suggest && (
                        <span className="pmb-brandpick__fit">
                          {" "}
                          · Fits this product
                        </span>
                      )}
                    </span>
                    <span className="pm-caption">
                      {k.covers} · {k.tone.toLowerCase()}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </section>
    </Modal>
  );
}

/** What Pro touch adds, shown on hover or focus wherever "Send for Pro touch" is offered (product page header, side panel) */
export function proTouchTip(reachPro: number, pending: number) {
  return `Our team makes what ListAI can't: a product video and Premium A+${reachPro > pending ? `. Can reach ${reachPro}` : ""}. Delivered at the benchmark within 48 hours; you review it first.`;
}
