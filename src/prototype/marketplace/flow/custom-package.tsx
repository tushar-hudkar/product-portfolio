"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, Clock, Wallet, Gem, Lock, X } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Segmented, Select, Switch } from "../core/components/controls";
import { Modal } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { aplusCredits, applyFix, fixes, proTouchWhat, scoreOf, type Assets, type FixId, type Tier } from "./data";
import { useFlow } from "./store";
import { DesktopNote, useIsMobile } from "./mobile";
import { BrandField, FixIcon, Lift, Thumb } from "./parts";

type Pack = { angle: number; lifestyle: number; infographic: number; video: number; aplus: boolean; tier: Tier; copy: boolean };

/** Score after the package, applying each quantity to the listing's current assets. Experts always meet the benchmark. */
function withPack(a: Assets, p: Pack): Assets {
  const n: Assets = { ...a, loss: { ...a.loss } };
  if (p.angle) {
    n.angles = a.angles + p.angle;
    delete n.loss.angle;
  }
  if (p.lifestyle) {
    n.lifestyle = a.lifestyle + p.lifestyle;
    delete n.loss.lifestyle;
  }
  if (p.infographic) {
    n.infographic = a.infographic + p.infographic;
    delete n.loss.infographic;
  }
  if (p.video) {
    n.video = a.video + p.video;
    delete n.loss.video;
  }
  if (p.copy) {
    n.text = 2;
    delete n.loss.title;
  }
  // Retouching is included free: experts retouch up to 2 product images.
  if (n.retouch < 2 && n.angles + n.lifestyle > n.retouch) {
    n.retouch = Math.min(2, n.angles + n.lifestyle);
    delete n.loss.retouch;
  }
  return p.aplus ? applyFix(n, "aplus", p.tier) : n;
}

/** What one row adds on its own, so each quantity shows its score effect. */
const rowGain = (a: Assets, p: Pack, key: keyof Pack) => {
  const zero: Pack = { angle: 0, lifestyle: 0, infographic: 0, video: 0, aplus: false, tier: p.tier, copy: false };
  return scoreOf(withPack(a, { ...zero, [key]: p[key] })) - scoreOf(withPack(a, zero));
};

/**
 * Recommended package: fill exactly what the listing is still missing, so work the seller already
 * did with AI is never redone. Opened from one item (the video slot, "Upgrade to Premium A+"),
 * only that item is picked; the rest stays one click away.
 */
/** focus "pro": just what only our team makes (video + Premium A+), from the quick view's Pro touch group. */
function recommended(a: Assets, focus?: FixId | "pro"): Pack {
  const all: Pack = {
    // Product angles aren't offered: our team can't shoot a product it doesn't have. They come from the seller's photos.
    angle: 0,
    lifestyle: Math.max(0, 2 - a.lifestyle) || (a.loss.lifestyle ? 1 : 0),
    infographic: a.infographic && !a.loss.infographic ? 0 : 1,
    video: a.video && !a.loss.video ? 0 : 1,
    aplus: a.aplus !== "premium",
    tier: "premium",
    copy: a.text < 2 || !!a.loss.title,
  };
  if (!focus) return all;
  if (focus === "pro") return { angle: 0, lifestyle: 0, infographic: 0, video: all.video, aplus: all.aplus, tier: "premium", copy: false };
  return { angle: 0, lifestyle: 0, infographic: 0, video: focus === "video" ? all.video || 1 : 0, aplus: focus === "aplus", tier: "premium", copy: false };
}

const price = { angle: fixes.angle.designer, lifestyle: fixes.lifestyle.designer, infographic: fixes.infographic.designer, video: fixes.video.designer, copy: fixes.title.designer };

/**
 * Pro touch: our in-house team works on one listing by hand. Every row shows the credits for the
 * chosen quantity and how many points it adds, capped by the score rules. Credits are only ever
 * used here, and the total is shown on the button before anything is charged.
 */
export function CustomPackage({ id, focus, onClose, onFixFirst }: { id: string; focus?: FixId | "pro"; onClose: () => void; onFixFirst?: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const credits = flow.shell.state.credits;
  // ListAI changes waiting for review are approved first: our team works from the approved version,
  // and the listing is frozen until delivery: ListAI's and our team's work go live together, in one publish (2026-12-06).
  const [step, setStep] = useState<"approve" | "package" | "done">(() => (it.status === "review" ? "approve" : "package"));
  const [pack, setPack] = useState<Pack>(() => recommended(a, focus));
  /** Expert delivery: 48 hours from now. */
  const [due] = useState(() => new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }));
  const mobile = useIsMobile();
  /** Free AI fixes still open: worth doing before the listing locks. */
  const freeLeft = flow.openIssues(id);

  const total =
    pack.angle * price.angle +
    pack.lifestyle * price.lifestyle +
    pack.infographic * price.infographic +
    pack.video * price.video +
    (pack.copy ? price.copy : 0) +
    (pack.aplus ? aplusCredits[pack.tier].designer : 0);
  const now = scoreOf(a);
  const after = scoreOf(withPack(a, pack));

  const rows: { key: "angle" | "lifestyle" | "infographic" | "video"; label: string; max: number; have: number; rule: string }[] = [
    { key: "lifestyle", label: "Lifestyle", max: 6, have: a.lifestyle, rule: "10 for the first, +5 for a second" },
    { key: "infographic", label: "Infographics", max: 5, have: a.infographic, rule: "15 for the first" },
    { key: "video", label: "Product video", max: 3, have: a.video, rule: "15 for the first" },
  ];

  const ordered: FixId[] = [
    ...(pack.angle ? (["angle"] as FixId[]) : []),
    ...(pack.copy ? (["title"] as FixId[]) : []),
    ...(after > now && withPack(a, pack).retouch > a.retouch ? (["retouch"] as FixId[]) : []),
    ...(Array.from({ length: Math.min(pack.lifestyle, Math.max(1, 2 - a.lifestyle)) }, () => "lifestyle") as FixId[]),
    ...(pack.infographic ? (["infographic"] as FixId[]) : []),
    ...(pack.video ? (["video"] as FixId[]) : []),
    ...(pack.aplus ? (["aplus"] as FixId[]) : []),
  ];
  const label = [
    pack.angle && `${pack.angle} angle${pack.angle > 1 ? "s" : ""}`,
    pack.copy && "title & description",
    pack.lifestyle && `${pack.lifestyle} lifestyle`,
    pack.infographic && `${pack.infographic} infographic${pack.infographic > 1 ? "s" : ""}`,
    pack.video && `${pack.video} video${pack.video > 1 ? "s" : ""}`,
    pack.aplus && `A+ ${pack.tier === "basic" ? "Basic" : "Premium"}`,
  ]
    .filter(Boolean)
    .join(", ");
  /** What the seller can tag with @ in their notes: everything in this order. */
  const mentionables = [...rows.filter((r) => pack[r.key]).map((r) => r.label), ...(pack.copy ? ["Title"] : []), ...(pack.aplus ? ["A+ content"] : []), "Product retouching"];

  const rowIcon: Record<(typeof rows)[number]["key"], FixId> = { angle: "angle", lifestyle: "lifestyle", infographic: "infographic", video: "video" };

  const finish = () => {
    onClose();
    notify({ tone: "success", message: `Sent for Pro touch. Ready to review by ${due}.` });
  };

  if (mobile)
    return (
      <Modal open onClose={onClose} size="sm" title="Pro touch" footer={<Button onClick={onClose}>Close</Button>}>
        <DesktopNote
          title="Set up Pro touch on your computer"
          text="Choosing items, quantities and notes for our team needs a bigger screen. Your free ListAI fixes, photos and approvals work here on your phone."
        />
      </Modal>
    );

  return (
    <>
      <Modal
        open={step === "approve"}
        onClose={onClose}
        size="sm"
        title="Approve your ListAI changes first"
        description={p.name}
        footer={
          <>
            <Button
              onClick={() => {
                onClose();
                flow.setReview(id);
                flow.setStage("review");
              }}
            >
              Review changes
            </Button>
            <Button
              variant="primary"
              icon={<Check />}
              onClick={() => {
                flow.approve([id]);
                setStep("package");
              }}
            >
              Approve and continue
            </Button>
          </>
        }
      >
        <p className="pm-body">This listing has ListAI changes waiting for your review. Our team works from the approved version.</p>
        <p className="pm-caption pmb-gap-8">The listing then waits for our team: your approved changes and the Pro touch work go live together, in one publish after delivery. That&apos;s one update on Amazon instead of two.</p>
      </Modal>

      <Modal open={step === "package"} onClose={onClose} size="xl" hideClose className="pmb-pkg2">
        <div className="pmb-pkg2__head">
          <div>
            <p className="pm-title-md">
              Pro touch <span className="pm-pro">Pro</span>
            </p>
            {/* Full width, one sentence per line, so it never ends on an orphan word */}
            <p className="pm-caption pmb-pkg2__what">
              {proTouchWhat.split(/(?<=\.) /).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <p className="pm-caption pm-inline-icon">
              <Clock aria-hidden="true" /> Ready to review by <strong>{due}</strong>
            </p>
          </div>
          <button className="pm-icon-btn" aria-label="Close" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="pmb-pkg2__grid">
          <section className="pmb-pkg2__pack" aria-labelledby="pkg-pick">
            <p id="pkg-pick" className="pm-overline">
              Recommended for this listing
            </p>
            <p className="pmb-pkg2__free">
              <span className="pmb-pkg2__freetext">Product retouching</span>
              <span className="pmb-pkg2__freebadge">Free</span>
            </p>
            <ul className="pmb-pkg2__rows">
              {rows.map((r) => {
                const g = rowGain(a, pack, r.key);
                return (
                  <li key={r.key} className="pmb-pkg2__row">
                    <span className="pmb-pkg2__icon">
                      <FixIcon id={rowIcon[r.key]} />
                    </span>
                    <span className="pmb-pkg2__label">
                      <span className="pm-title-sm">{r.label}</span>
                      <span className="pm-caption">Has {r.have}</span>
                    </span>
                    <Select
                      size="sm"
                      label={`${r.label} quantity`}
                      hideLabel
                      value={pack[r.key]}
                      options={Array.from({ length: r.max + 1 }, (_, i) => i)}
                      onChange={(v) => setPack({ ...pack, [r.key]: +v })}
                    />
                    <span className="pmb-pkg2__pts">{pack[r.key] && g > 0 ? `+${g} pts` : ""}</span>
                    <span className="pmb-pkg2__cr">{pack[r.key] * price[r.key]} cr</span>
                  </li>
                );
              })}
              <li className="pmb-pkg2__row">
                <span className="pmb-pkg2__icon">
                  <FixIcon id="title" />
                </span>
                <span className="pmb-pkg2__label">
                  <span className="pm-title-sm">Title &amp; description</span>
                  <span className="pm-caption">{a.text === 2 && !a.loss.title ? "Covers search keywords" : "Written by a copywriter"}</span>
                </span>
                <span className="pmb-pkg2__aplus">
                  <Switch label="Include title and description" checked={pack.copy} onChange={(v) => setPack({ ...pack, copy: v })} />
                </span>
                <span className="pmb-pkg2__pts">{pack.copy && rowGain(a, pack, "copy") > 0 ? `+${rowGain(a, pack, "copy")} pts` : ""}</span>
                <span className="pmb-pkg2__cr">{pack.copy ? price.copy : 0} cr</span>
              </li>
              <li className="pmb-pkg2__row">
                <span className="pmb-pkg2__icon">
                  <FixIcon id="aplus" />
                </span>
                <span className="pmb-pkg2__label">
                  <span className="pm-title-sm">A+ content</span>
                  <span className="pm-caption">{a.aplus === "none" ? "Not added yet" : `Has ${a.aplus === "basic" ? "Basic" : "Premium"}`}</span>
                </span>
                <span className="pmb-pkg2__aplus">
                  <Switch label="Include A+ content" checked={pack.aplus} onChange={(v) => setPack({ ...pack, aplus: v })} />
                  <Segmented<Tier>
                    label="A+ type"
                    value={pack.tier}
                    disabled={!pack.aplus}
                    options={[
                      { value: "basic", label: "Basic" },
                      { value: "premium", label: "Premium" },
                    ]}
                    onChange={(v) => setPack({ ...pack, tier: v })}
                  />
                </span>
                <span className="pmb-pkg2__pts">{pack.aplus && rowGain(a, pack, "aplus") > 0 ? `+${rowGain(a, pack, "aplus")} pts` : ""}</span>
                <span className="pmb-pkg2__cr">{pack.aplus ? aplusCredits[pack.tier].designer : 0} cr</span>
              </li>
            </ul>
          </section>

          <section className="pmb-pkg2__notes" aria-labelledby="pkg-notes">
            <BrandField ids={[id]} />
            <MentionNotes id={`pkg-${id}`} labelId="pkg-notes" options={mentionables} />
          </section>
        </div>

        <p className="pmb-pkg2__lock pm-caption">
          <Lock aria-hidden="true" />
          <span>
            Editing pauses until delivery, because our team works from this version. You can cancel for a full refund until they start (about 1 hour).
            {freeLeft.length > 0 && onFixFirst && (
              <>
                {" "}
                ListAI can still improve {freeLeft.length} part{freeLeft.length > 1 ? "s" : ""} for free.{" "}
                <button
                  className="pmb-link pmb-ai-link"
                  onClick={() => {
                    onClose();
                    onFixFirst();
                  }}
                >
                  Fix with ListAI first
                </button>
              </>
            )}
          </span>
        </p>

        <div className="pmb-pkg2__foot">
          <span className="pmb-pkg2__sum">
            <span className="pm-caption">Score after delivery</span>
            <Lift from={now} to={after} />
          </span>
          <span className="pmb-pkg2__div" aria-hidden="true" />
          <span className="pmb-pkg2__sum">
            <span className="pm-caption">Credits</span>
            <strong>
              <Wallet aria-hidden="true" /> {total}
            </strong>
            <span className="pm-caption">of {credits.toFixed(0)}</span>
          </span>
          {total > credits ? (
            <Button
              variant="primary"
              onClick={() => {
                const n = Math.ceil((total - credits) / 100) * 100;
                flow.shell.addCredits(n);
                notify({ tone: "success", message: `${n} credits added (simulated top-up).` });
              }}
            >
              Add {Math.ceil((total - credits) / 100) * 100} credits
            </Button>
          ) : (
            <Button
              variant="primary"
              className="is-pro-cta"
              icon={<Gem />}
              disabled={total === 0}
              onClick={() => {
                flow.orderPro([{ id, fs: ordered, credits: total }], pack.tier);
                setStep("done");
              }}
            >
              Send for Pro touch · {total} credits
            </Button>
          )}
        </div>
      </Modal>

      <Modal open={step === "done"} onClose={finish} size="sm" className="pmb-placed" labelledBy="pmb-placed-title">
        <div className="pmb-placed__head">
          <span className="pmb-placed__icon">
            <CircleCheck aria-hidden="true" />
          </span>
          <h2 id="pmb-placed-title" className="pm-title-md">Sent for Pro touch</h2>
          <p className="pm-body pmb-placed__sub">We&apos;ll let you know when it&apos;s ready. Nothing our team makes goes live until you approve it.</p>
        </div>

        <div className="pmb-placed__card">
          <div className="pmb-placed__product">
            <Thumb size={40} name={p.name} />
            <span className="pm-title-sm pmb-ellipsis">{p.name}</span>
          </div>
          <dl className="pmb-placed__rows">
            <div>
              <dt>Being made</dt>
              <dd>{label}</dd>
            </div>
            <div>
              <dt>Ready to review</dt>
              <dd>
                <strong>{due}</strong>
              </dd>
            </div>
            <div>
              <dt>Score</dt>
              <dd>
                <Lift from={now} to={after} />
              </dd>
            </div>
            <div>
              <dt>Credits used</dt>
              <dd className="pm-inline-icon">
                <Wallet className="pmb-credit-ico" aria-hidden="true" /> {total}
              </dd>
            </div>
          </dl>
        </div>

        <Button variant="primary" className="pmb-placed__done" onClick={finish}>
          Done
        </Button>
      </Modal>
    </>
  );
}

/**
 * One notes box for the whole order. Type @ to tag an asset type ("@Lifestyle use a café scene");
 * tags are highlighted in place. Notes save automatically as you type.
 */
function MentionNotes({ id, labelId, options }: { id: string; labelId: string; options: string[] }) {
  const [text, setText] = useState(() => savedNotes.get(id) ?? "");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">(savedNotes.has(id) ? "saved" : "idle");
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const matches = query === null ? [] : options.filter((o) => o.toLowerCase().startsWith(query.toLowerCase()));

  useEffect(() => {
    if (saved !== "saving") return;
    const t = setTimeout(() => {
      savedNotes.set(id, text);
      setSaved("saved");
    }, 700);
    return () => clearTimeout(t);
  }, [text, saved, id]);

  const update = (v: string, caret: number) => {
    setText(v);
    setSaved("saving");
    const m = /@([\w+ ]{0,20})$/.exec(v.slice(0, caret));
    setQuery(m && !m[1].includes("  ") ? m[1] : null);
    setActive(0);
  };
  const pick = (opt: string) => {
    const el = ref.current;
    if (!el) return;
    const caret = el.selectionStart;
    const before = text.slice(0, caret).replace(/@[\w+ ]{0,20}$/, `@${opt} `);
    const next = before + text.slice(caret);
    setText(next);
    setSaved("saving");
    setQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(before.length, before.length);
    });
  };
  const tagRe = new RegExp(`(@(?:${options.map((o) => o.replace(/[+]/g, "\\+")).join("|")}))`, "g");

  return (
    <div className="pmb-notes">
      <span className="pmb-notes__top">
        <label id={labelId} htmlFor={`${id}-ta`} className="pm-title-sm">
          Notes for our team <span className="pm-caption">(optional)</span>
        </label>
        <span className="pm-caption pmb-notes__save" aria-live="polite">
          {saved === "saving" ? "Saving…" : saved === "saved" ? (
            <>
              <Check aria-hidden="true" /> Saved
            </>
          ) : null}
        </span>
      </span>
      <div className="pmb-notes__field">
        <div ref={mirror} className="pmb-notes__mirror" aria-hidden="true">
          {text.split(tagRe).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>))}
          {"\n"}
        </div>
        <textarea
          ref={ref}
          id={`${id}-ta`}
          className="pmb-notes__ta"
          rows={8}
          value={text}
          placeholder="Share references, colours or styling ideas. Type @ to point at one asset, e.g. @Lifestyle"
          onChange={(e) => update(e.target.value, e.target.selectionStart)}
          onScroll={(e) => mirror.current && (mirror.current.scrollTop = e.currentTarget.scrollTop)}
          onKeyDown={(e) => {
            if (!matches.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => (i + 1) % matches.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i - 1 + matches.length) % matches.length);
            } else if (e.key === "Enter" || e.key === "Tab") {
              e.preventDefault();
              pick(matches[active]);
            } else if (e.key === "Escape") setQuery(null);
          }}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={matches.length ? `${id}-list` : undefined}
          aria-expanded={matches.length > 0}
        />
        {matches.length > 0 && (
          <ul id={`${id}-list`} role="listbox" className="pmb-notes__list" aria-label="Assets in this order">
            {matches.map((o, i) => (
              <li key={o} role="option" aria-selected={i === active} className={cx(i === active && "is-active")} onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}>
                @{o}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="pm-caption">Type @ to tag an asset type. Notes save automatically.</p>
    </div>
  );
}

/** Notes survive closing and reopening the package (prototype memory). */
const savedNotes = new Map<string, string>();
