"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useStore as useShellStore } from "../core/store";
import type { Product } from "../core/data/listing";
import { issuesFor, type Resolution, type Resolutions } from "./rejections";
import { applyFix, assetsFor, brandForName, type ExtraKind, categoryFor, creditsFor, fixOrder, gainOf, genLoss, MISBRANDED, scoreOf, type Assets, type Category, type FixId, type Quality, type Tier } from "./data";
import { draftProducts } from "./catalog";

/** One page (the catalogue) plus two focused full-screen views. No pipeline tabs. */
export type Stage = "catalogue" | "review" | "editor";
export type Status = "new" | "generating" | "review" | "designer" | "approved" | "publishing" | "live" | "error";
export type Source = "amazon" | "upload" | "csv";

/** Parts that can be recreated as an editable ListAI version. */
export type Remakeable = "infographic" | "aplus";

export type Item = {
  id: string;
  index: number;
  status: Status;
  /** Fixes made in Dresma, not yet on Amazon. */
  fixed: FixId[];
  /** Fixes with Pro touch, our in-house team (arrive in 48h). While any are open the listing is locked for editing. */
  designer: FixId[];
  /** Assets the seller deleted, by part (applied after fixes). `liveDrop` is what's already gone on Amazon. */
  drop?: Partial<Record<FixId, number>>;
  liveDrop?: Partial<Record<FixId, number>>;
  /** Times each AI-made part was regenerated (free); a regenerated asset lands at the benchmark. */
  regen?: Partial<Record<FixId, number>>;
  /** The seller's own wording for the title or description (typed, or an AI edit they applied). */
  copy?: { title?: string; description?: string; bullets?: string[] };
  /**
   * The seller's own product details and hidden search terms (2026-12-01). Kept apart from `copy`, so restoring or
   * regenerating the title and description never wipes them. `termsTake` counts ListAI regenerations of the terms.
   */
  facts?: { details?: Record<string, string>; terms?: string; termsTake?: number };
  /**
   * A shoot request sent to the Do My Shoot app (iOS/Android, same Dresma account). The app guides each
   * missing angle by the marketplace's image rules; photos sync back to this listing automatically.
   */
  shoot?: { at: number; angles: number };
  /** Searches the seller put in Amazon's hidden search terms field, and ones they marked not relevant. */
  kw?: { terms: string[]; hidden: string[] };
  /** Edits the seller asked for, by gallery slot or copy field ("warmer light", "replaced with your photo", "edited by you"). */
  edits?: Record<string, string>;
  /** The open Pro touch order: credits used, when it was placed and when it's due. */
  pro?: { credits: number; at: number; due: string; tier?: Tier };
  /** When our team last delivered Pro touch work: revisions are open for 7 days from here. */
  proDeliveredAt?: number;
  /** Revision rounds used per Pro-made part (2 free per part, within the 7 days). */
  revRounds?: Partial<Record<FixId, number>>;
  /** Revisions our team is working on. Only that part pauses; the rest of the listing stays editable. */
  revising?: { f: FixId; note: string; due: string; round: number }[];
  /** A Pro touch delivery (or revision) the seller hasn't reviewed yet: extras wait until it's reviewed. */
  proUnreviewed?: boolean;
  /** Extras from our team: don't change the score, don't lock the listing. One open order at a time. */
  extras?: { order?: { items: Partial<Record<ExtraKind, number>>; credits: number; due: string; note: string }; delivered: { items: Partial<Record<ExtraKind, number>>; at: string }[] };
  /**
   * An infographic or A+ imported from Amazon, recreated by ListAI as an editable version (2026-12-01). The new one
   * sits next to the original so the seller can compare; `original: false` once they delete the original.
   * Same content, so the score doesn't change. Amazon shows one A+ per listing, so for A+ the new one is what publishes.
   */
  remade?: Partial<Record<Remakeable, { original: boolean; live?: boolean }>>;
  /** Fixes that are live on Amazon. */
  live: FixId[];
  /** Fixes made by our experts: always meet the benchmark. */
  expert: FixId[];
  /** A+ tier chosen for this listing. */
  tier: Tier;
  /** The A+ tier that's live on Amazon. Kept apart from `tier` (the one in Dresma), so upgrading to Premium in Dresma
   *  doesn't change the live score before it's published (2026-12-06). Set on every publish. */
  liveTier?: Tier;
  /** What was on Amazon before the latest publish, kept 30 days so the seller can roll back (2026-12-06). */
  prev?: Snapshot;
  variant: number;
  /** Variant that was live when last published. */
  lv: number;
  category: Category;
  categoryConfirmed?: boolean;
  source: Source;
  /** Not on Amazon yet; doesn't count towards the catalogue score until published. */
  draft?: boolean;
  sku?: string;
  /** Arrived after the first import (shows a "New" tag). */
  isNew?: boolean;
  archived?: boolean;
  /** Edited on Seller Central at the last sync. */
  changedOnAmazon?: string;
  titleTrimmed?: boolean;
  /** How the seller fixed each issue Amazon raised (see rejections.ts). */
  resolved?: Resolutions;
  /** Fixed and sent back to Amazon after a rejection; Amazon accepted it. */
  resubmitted?: boolean;
  /** The brand this listing belongs to; content ListAI creates follows its brand kit. Defaults to the brand that fits the product. */
  brand?: string;
  /** The seller has seen ListAI's brand suggestion and chose (moved it, or kept it as it is). */
  brandChecked?: boolean;
};

/** The Amazon side of a listing at one moment: enough to put it back exactly. */
export type Snapshot = Pick<Item, "live" | "lv" | "liveTier" | "liveDrop" | "remade"> & { at: string; until: string };

export type PlanFix = { on: boolean; quality: Quality; tier?: Tier };
export type FixConfig = Record<FixId, PlanFix>;
export type LogEntry = { text: string; from: number; to: number };

type State = {
  stage: Stage;
  back: Exclude<Stage, "editor">;
  items: Record<string, Item>;
  /** Listings added after the first import, newest first. */
  extra: Product[];
  /** What each listing had when it arrived (or at the last sync); fixes build on this. */
  start: Record<string, Assets>;
  config: FixConfig;
  autoApprove: boolean;
  /** "Skip 3 draft listings" unticked at import: the drafts come in too, as drafts. */
  importDrafts?: boolean;
  run: "idle" | "running" | "done";
  runIds: string[];
  lastRun: { ids: string[]; credits: number } | null;
  publish: "idle" | "running" | "done";
  publishFrom: number;
  publishIds: string[];
  /** Approved listings scheduled to publish tonight at 2:00 AM ("Simulate 2:00 AM" runs it). */
  scheduled: string[];
  rejected: boolean;
  editorId: string | null;
  reviewId: string | null;
  /** Why the catalogue score last moved. */
  log: LogEntry[];
  /** How many log entries the seller has dismissed from Next steps. */
  seenLog: number;
  syncs: number;
  autoSync: boolean;
  /** The AI's integration check found one missing permission; the seller can grant it. */
  searchTerms: boolean;
  /** The seller let Dresma read sales and stock reports. Optional at connect; without it Insights falls back to
   *  scores and the season ahead (2026-12-06). */
  salesData: boolean;
};

export const fixConfig = (on: boolean | FixId[]): FixConfig => {
  const isOn = (f: FixId) => (Array.isArray(on) ? on.includes(f) : on);
  return {
    infographic: { on: isOn("infographic"), quality: "ai" },
    title: { on: isOn("title"), quality: "ai" },
    aplus: { on: isOn("aplus"), quality: "ai", tier: "basic" },
    angle: { on: isOn("angle"), quality: "ai" },
    retouch: { on: isOn("retouch"), quality: "ai" },
    lifestyle: { on: isOn("lifestyle"), quality: "ai" },
    video: { on: isOn("video"), quality: "ai" },
  };
};

const initial: State = {
  stage: "catalogue",
  back: "catalogue",
  items: {},
  extra: [],
  start: {},
  config: fixConfig(false),
  autoApprove: false,
  run: "idle",
  runIds: [],
  lastRun: null,
  publish: "idle",
  publishFrom: 0,
  publishIds: [],
  scheduled: [],
  rejected: false,
  editorId: null,
  reviewId: null,
  log: [],
  seenLog: 0,
  syncs: 0,
  autoSync: false,
  searchTerms: false,
  salesData: true,
};

/* ── Pure score maths (used inside state updates too) ── */

/** Any change to a listing on Amazon (or approved) waits for review again. */
const changed = (st: Status): Status => (["new", "live", "approved"].includes(st) ? "review" : st);

const counted = (it: Item) => !it.draft && !it.archived;
/** Fixes in score order, keeping repeats (a second lifestyle view is a second fix). */
const ordered = (fs: FixId[]) => fixOrder.flatMap((f) => fs.filter((x) => x === f));

/** A listing's assets: what it started with, plus fixes (live only, or live + pending). */
/** Amazon's version of a listing right now, stamped with today's date (and the 30-day window for rolling back). */
const snapshot = (it: Item): Snapshot => {
  const day = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return { live: it.live, lv: it.lv, liveTier: it.liveTier, liveDrop: it.liveDrop, remade: it.remade, at: day(Date.now()), until: day(Date.now() + 30 * 86_400_000) };
};
/**
 * Roll back: Amazon goes back to the version before the latest publish. Nothing is lost: what that publish sent comes
 * back into Dresma as changes waiting for review, made exactly as they were (same variant), so it can be published again.
 */
export const rolledBack = (it: Item): Item => {
  const p = it.prev!;
  const back = it.live.filter((f) => !p.live.includes(f));
  return {
    ...it,
    live: p.live,
    lv: p.lv,
    liveTier: p.liveTier,
    liveDrop: p.liveDrop,
    remade: p.remade,
    fixed: [...new Set([...it.fixed, ...back])],
    prev: undefined,
    status: "review",
  };
};
/** Can be rolled back now: published from Dresma before, and nothing else is happening to it. */
export const canRollBack = (it?: Item) => !!it?.prev && !it.designer.length && !(it.revising?.length ?? 0) && ["live", "review", "approved"].includes(it.status);

/**
 * Can go to Amazon now: approved, and not frozen by our team's work. While Pro touch or a requested change is in
 * progress the listing waits, so it's published once with everything, not twice (2026-12-06).
 */
export const publishable = (it?: Item) => !!it && it.status === "approved" && !it.designer.length && !(it.revising?.length ?? 0);

export function assetsOf(s: State, id: string, pending: boolean): Assets {
  const it = s.items[id];
  let a = s.start[id];
  if (!it || !a) return a;
  const q = (f: FixId): Quality => (it.expert.includes(f) ? "designer" : "ai");
  const r = (f: FixId) => it.regen?.[f] ?? 0;
  // Each run of the same fix is a new attempt: the 2nd lifestyle run is a fresh generation, not a replay of the 1st.
  // Without this, a run that landed below the benchmark replayed the same flaw forever ("Improve quality" did nothing).
  const tries: Partial<Record<FixId, number>> = {};
  const attempt = (f: FixId) => (tries[f] = (tries[f] ?? -1) + 1);
  for (const f of ordered(it.live)) a = applyFix(a, f, it.liveTier ?? it.tier, genLoss(it.index, it.lv + r(f) + attempt(f), f, q(f)));
  if (pending) for (const f of ordered(it.fixed)) a = applyFix(a, f, it.tier, genLoss(it.index, it.variant + r(f) + attempt(f), f, q(f)));
  // A recreated infographic or A+ is made at the benchmark: an original that fell short no longer costs points
  // (in Dresma straight away; on Amazon once it's published)
  for (const part of ["infographic", "aplus"] as const)
    if (it.remade?.[part] && (pending || it.remade[part]!.live) && a.loss[part]) {
      const loss = { ...a.loss };
      delete loss[part];
      a = { ...a, loss };
    }
  const d = pending ? it.drop : it.liveDrop;
  return d ? dropAssets(a, d, s.start[id]) : a;
}

/** Take deleted assets away (one count per deletion; A+ goes back to none). */
function dropAssets(a: Assets, d: Partial<Record<FixId, number>>, start: Assets): Assets {
  const n: Assets = { ...a, loss: { ...a.loss } };
  // "Restore original" copy: back to what the listing had on Amazon.
  if (d.title) {
    n.text = Math.min(a.text, start.text) as Assets["text"];
    delete n.loss.title;
  }
  const less = (v: number, f: FixId) => Math.max(0, v - (d[f] ?? 0));
  n.angles = less(a.angles, "angle");
  n.lifestyle = less(a.lifestyle, "lifestyle");
  n.infographic = less(a.infographic, "infographic");
  n.video = less(a.video, "video");
  if (d.aplus) n.aplus = "none";
  n.retouch = Math.min(n.retouch, n.angles + n.lifestyle);
  (["lifestyle", "infographic", "video", "aplus"] as FixId[]).forEach((f) => d[f] && delete n.loss[f]);
  return n;
}

/** Add fixes to a listing: a part the seller deleted earlier is restored first, so nothing is counted twice. */
const withFixes = (it: Item, fs: FixId[]) => {
  const drop = { ...(it.drop ?? {}) };
  const fixed = [...it.fixed];
  fs.forEach((f) => {
    if ((drop[f] ?? 0) > 0) drop[f] = drop[f]! - 1;
    else fixed.push(f);
  });
  return { fixed, drop };
};
const liveOf = (s: State, id: string) => (s.start[id] ? scoreOf(assetsOf(s, id, false)) : 0);
const pendingOf = (s: State, id: string) => (s.start[id] ? scoreOf(assetsOf(s, id, true)) : 0);
/** Fixes that would still add points (not already being made). */
// "Open" means AI can still make it, for free. A product video and Premium A+ are Pro touch only,
// and a listing with Pro touch in progress is locked, so nothing is open on it.
const openOf = (s: State, id: string) => {
  const it = s.items[id];
  if (!it || !s.start[id] || it.designer.length) return [];
  const a = assetsOf(s, id, true);
  // A part ListAI already made is open again when that run landed below the benchmark (an infographic with text
  // too small, say); the next run is a fresh attempt. Before, only lifestyle could be redone, so a below-benchmark
  // infographic showed "Fix with ListAI" that did nothing. (2026-12-06)
  return fixOrder.filter((f) => f !== "video" && f !== "angle" && (!it.fixed.includes(f) || f === "lifestyle" || !!a.loss[f] || (it.drop?.[f] ?? 0) > 0) && gainOf(a, f, "basic") > 0);
};
/** Product angles still missing: only the seller can add these (their photos, or Do My Shoot). */
const photosOf = (s: State, id: string) => {
  const it = s.items[id];
  if (!it || !s.start[id] || it.designer.length) return false;
  return gainOf(assetsOf(s, id, true), "angle") > 0;
};
/** Parts only Pro touch can add to this listing now (video, Premium A+). */
const proOf = (s: State, id: string) => {
  const it = s.items[id];
  if (!it || !s.start[id] || it.designer.length) return [];
  const a = assetsOf(s, id, true);
  // Premium A+ is offered as an upgrade once Basic A+ exists (AI makes Basic for free first).
  return (["video", "aplus"] as FixId[]).filter((f) => (f === "aplus" ? a.aplus === "basic" && gainOf(a, f, "premium") > 0 : gainOf(a, f) > 0));
};
/** Catalogue score = average live score of every listing that is on Amazon. */
export const catalogueScore = (s: State, pending = false) => {
  const ids = Object.values(s.items).filter(counted).map((i) => i.id);
  if (!ids.length) return 0;
  return Math.round(ids.reduce((a, id) => a + (pending ? pendingOf(s, id) : liveOf(s, id)), 0) / ids.length);
};

const newItem = (id: string, index: number, name: string, source: Source, extra: Partial<Item> = {}): Item => ({
  id,
  index,
  status: "new",
  fixed: [],
  designer: [],
  live: [],
  expert: [],
  tier: "basic",
  variant: 0,
  lv: 0,
  category: categoryFor(name, index),
  source,
  ...extra,
});

export type NewListing = { p: Product; source: Source; draft?: boolean; assets?: Assets; sku?: string };

function useFlowValue() {
  const shell = useShellStore();
  const { spend, addCredits } = shell;
  const [state, setState] = useState<State>(initial);
  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);
  const patchItems = useCallback((fn: (it: Item) => Item | null) => {
    setState((s) => {
      const items = { ...s.items };
      for (const id in items) {
        const n = fn(items[id]);
        if (n) items[id] = n;
      }
      return { ...s, items };
    });
  }, []);

  // Build items once the first import lands (state adjusted during render, no effect needed).
  const shellProducts = shell.state.products;
  if (shellProducts.length && !Object.keys(state.items).length) {
    const items: Record<string, Item> = {};
    const start: Record<string, Assets> = {};
    shellProducts.forEach((p, index) => {
      items[p.id] = newItem(p.id, index, p.name, "amazon", p.id === MISBRANDED ? { brand: "apparel" } : {});
      start[p.id] = assetsFor(p, index);
    });
    // Drafts from Seller Central, only if the seller chose to import them
    const drafts = state.importDrafts ? draftProducts() : [];
    drafts.forEach((p, i) => {
      const index = shellProducts.length + i;
      items[p.id] = newItem(p.id, index, p.name, "amazon", { draft: true, sku: `MYK-D0${i + 1}` });
      start[p.id] = assetsFor(p, index);
    });
    setState((s) => ({ ...s, items, start, extra: [...drafts, ...s.extra] }));
  }

  const products = useMemo(
    () => [...state.extra, ...shellProducts].filter((p) => state.items[p.id] && !state.items[p.id].archived),
    [state.extra, shellProducts, state.items],
  );
  const byId = useMemo(
    () => Object.fromEntries([...state.extra, ...shellProducts].map((p) => [p.id, p])) as Record<string, Product>,
    [state.extra, shellProducts],
  );

  const helpers = useMemo(() => {
    const product = (id: string) => byId[id];
    const liveScore = (id: string) => liveOf(state, id);
    /** The live score after a roll back, for the confirmation. */
    const rollBackScore = (id: string) => liveOf({ ...state, items: { ...state.items, [id]: rolledBack(state.items[id]) } }, id);
    const pendingScore = (id: string) => pendingOf(state, id);
    const startAssets = (id: string) => state.start[id];
    const liveAssets = (id: string) => assetsOf(state, id, false);
    const pendingAssets = (id: string) => assetsOf(state, id, true);
    const openIssues = (id: string) => openOf(state, id);
    const proIssues = (id: string) => proOf(state, id);
    /** Locked while Pro touch is in progress: view only, and not published until the work is delivered and reviewed. */
    const withPro = (id: string) => (state.items[id]?.designer.length ?? 0) > 0;
    /** Approved, not frozen by Pro touch: can be published or scheduled now. */
    const canPublish = (id: string) => publishable(state.items[id]);
    /** Approved and waiting for tonight's 2:00 AM publish. */
    const isScheduled = (id: string) => publishable(state.items[id]) && state.scheduled.includes(id);
    /** Best score with free AI, and with Pro touch on top (video + Premium A+). */
    /** Best score with free AI; then adding the seller's own angle photos; then Pro touch on top (video + Premium A+). */
    const reachOf = (id: string) => {
      const it = state.items[id];
      let free = assetsOf(state, id, true);
      if (!it || !free) return { free: 0, photos: 0, pro: 0 };
      openOf(state, id).forEach((f) => (free = applyFix(free, f, "basic")));
      const photos = photosOf(state, id) ? applyFix(applyFix(free, "angle"), "retouch") : free;
      let pro = applyFix(photos, "video");
      pro = applyFix(pro, "aplus", "premium");
      return { free: scoreOf(free), photos: scoreOf(photos), pro: scoreOf(pro) };
    };
    const needsPhotos = (id: string) => photosOf(state, id);
    /** Listings that can start a new fix right now. */
    // Includes listings already partly improved (in review, approved, with designers): what's left can still be fixed.
    const fixable = (id: string) => ["new", "live", "review", "approved", "designer"].includes(state.items[id]?.status) && openIssues(id).length > 0;
    const gain = (id: string, f: FixId, tier?: Tier) => gainOf(pendingAssets(id), f, tier ?? state.items[id]?.tier);
    /** What a set of fixes would do for one listing (assuming results meet the benchmark). */
    const planFor = (id: string, cfg: FixConfig) => {
      const open = openIssues(id);
      const on = open.filter((f) => cfg[f].on);
      const now = pendingAssets(id);
      const tier = cfg.aplus.tier ?? "basic";
      let after = now;
      on.forEach((f) => (after = applyFix(after, f, tier)));
      return {
        ai: on.filter((f) => cfg[f].quality === "ai"),
        designer: on.filter((f) => cfg[f].quality === "designer"),
        credits: on.reduce((a, f) => a + creditsFor(now, f, cfg[f].quality, tier), 0),
        after: scoreOf(after),
      };
    };
    /**
     * Can the seller ask for a change to this Pro-made part? 2 free rounds per part, within 7 days of delivery.
     * Returns the round it would be, what's left, when the window closes, and why not when it can't.
     */
    const revisionOf = (id: string, f: FixId) => {
      const it = state.items[id];
      const max = 2;
      const used = it?.revRounds?.[f] ?? 0;
      const open = it?.revising?.find((r) => r.f === f);
      const ends = it?.proDeliveredAt ? new Date(it.proDeliveredAt + 7 * 86_400_000) : null;
      const endsLabel = ends?.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) ?? "";
      const inWindow = !!ends && Date.now() < ends.getTime();
      const reason = open ? "in-progress" : !inWindow ? "closed" : used >= max ? "used" : null;
      return { round: used + 1, used, max, left: max - used, endsLabel, open, can: !reason, reason };
    };
    /** Extras wait until the last Pro touch delivery is reviewed (our team builds on the version you approve). */
    const extrasGate = (id: string) => {
      const it = state.items[id];
      if (!it) return "none" as const;
      if (it.extras?.order) return "open" as const;
      if (it.proUnreviewed && it.status === "review") return "review" as const;
      return "ok" as const;
    };
    /** A listing's brand: the one it's tied to, else the brand that fits the product. */
    const brandOf = (id: string) => state.items[id]?.brand ?? brandForName(byId[id]?.name ?? "");
    /** ListAI thinks the listing belongs to another brand (e.g. footwear tied to Maayka Apparel). Null once the seller has chosen. */
    const brandHint = (id: string) => {
      const it = state.items[id];
      if (!it || it.brandChecked || !byId[id]) return null;
      const fit = brandForName(byId[id].name);
      return fit !== brandOf(id) ? fit : null;
    };
    const idLabel = (id: string) => {
      const it = state.items[id];
      return it?.draft ? `SKU ${it.sku ?? "—"}` : `ASIN ${byId[id]?.asin}`;
    };
    /** The same label with the code set apart, so the code can take its own (mono) face. */
    const idNode = (id: string) => {
      const it = state.items[id];
      const [kind, code] = it?.draft ? ["SKU", it.sku ?? "—"] : ["ASIN", byId[id]?.asin ?? ""];
      return (
        <>
          {kind} <span className="pmb-id">{code}</span>
        </>
      );
    };
    return {
      product,
      liveScore,
      rollBackScore,
      canRollBack: (id: string) => canRollBack(state.items[id]),
      pendingScore,
      startAssets,
      liveAssets,
      pendingAssets,
      openIssues,
      proIssues,
      withPro,
      isScheduled,
      canPublish,
      reachOf,
      needsPhotos,
      fixable,
      gain,
      planFor,
      idLabel,
      idNode,
      brandOf,
      brandHint,
      revisionOf,
      extrasGate,
      score: catalogueScore(state),
      projected: catalogueScore(state, true),
      countedIds: Object.values(state.items).filter(counted).map((i) => i.id),
    };
  }, [byId, state]);

  const actions = useMemo(
    () => ({
      setStage: (stage: Exclude<Stage, "editor">) => set({ stage }),
      openEditor: (id: string) => set((s) => ({ stage: "editor", editorId: id, back: s.stage === "editor" ? s.back : s.stage })),
      closeEditor: () => set((s) => ({ stage: s.back })),
      setReview: (id: string | null) => set({ reviewId: id }),
      /** Tie one or more listings to a different brand. Other listings keep theirs. A deliberate choice, so no more brand hints for them. */
      setListingBrand: (ids: string[], brand: string) =>
        set((s) => ({ items: Object.fromEntries(Object.entries(s.items).map(([k, it]) => [k, ids.includes(k) ? { ...it, brand, brandChecked: true } : it])) })),
      /** The seller keeps the brand ListAI questioned. */
      keepBrand: (ids: string[]) =>
        set((s) => ({ items: Object.fromEntries(Object.entries(s.items).map(([k, it]) => [k, ids.includes(k) ? { ...it, brandChecked: true } : it])) })),
      setAutoApprove: (autoApprove: boolean) => set({ autoApprove }),
      setImportDrafts: (importDrafts: boolean) => set({ importDrafts }),
      setAutoSync: (autoSync: boolean) => set({ autoSync }),
      reauthorize: () => set({ searchTerms: true }),
      setSalesData: (salesData: boolean) => set({ salesData }),
      /** The seller picked a different category: the listing is re-checked against its rules, so it waits for review. */
      changeCategory: (id: string, main: string, sub: string) =>
        patchItems((it) => (it.id === id ? { ...it, categoryConfirmed: true, category: { main, sub, confidence: 100 }, status: changed(it.status) } : null)),
      confirmCategory: (id: string, sub?: string) =>
        patchItems((it) => (it.id === id ? { ...it, categoryConfirmed: true, category: sub ? { main: it.category.altMain ?? it.category.main, sub, confidence: 100 } : { ...it.category, confidence: 100, alt: undefined } } : null)),

      /** Run AI (and/or designers) on a set of listings. Results land in review. */
      startRun: (ids: string[], config: FixConfig, credits: number) => {
        spend(credits);
        set((s) => {
          // Only listings with something to do under this config: one with nothing left came back "With Pro touch"
          // (no AI fixes → designer status) though nothing was ordered. (2026-12-06)
          ids = ids.filter((id) => openOf(s, id).some((f) => config[f].on));
          const items = { ...s.items };
          ids.forEach((id) => (items[id] = { ...items[id], status: "generating" }));
          return { items, config, run: "running", runIds: ids, lastRun: { ids, credits } };
        });
      },
      tickRun: (n: number) =>
        set((s) => {
          const items = { ...s.items };
          const queue = s.runIds.filter((id) => items[id].status === "generating").slice(0, n);
          queue.forEach((id) => {
            const it = items[id];
            const on = openOf(s, id).filter((f) => s.config[f].on);
            const ai = on.filter((f) => s.config[f].quality === "ai");
            const designer = on.filter((f) => s.config[f].quality === "designer");
            const next: Item = { ...it, ...withFixes(it, ai), designer: [...it.designer, ...designer], tier: on.includes("aplus") ? "basic" : it.tier };
            const after = pendingOf({ ...s, items: { ...items, [id]: next } }, id);
            next.status = !ai.length ? "designer" : s.autoApprove && after > 70 ? "approved" : "review";
            items[id] = next;
          });
          const left = s.runIds.some((id) => items[id].status === "generating");
          return { items, run: left ? "running" : "done" };
        }),
      /** Simulate our designers delivering (normally within 48 hours). */
      deliverDesigners: () =>
        patchItems((it) => {
          if (it.status === "publishing") return null;
          const order = it.designer.length > 0;
          const revs = it.revising?.length ?? 0;
          const extra = it.extras?.order;
          if (!order && !revs && !extra) return null;
          // Extras alone: files delivered next to the listing; nothing on it changes, so no review needed
          const extras = extra ? { order: undefined, delivered: [...(it.extras?.delivered ?? []), { items: extra.items, at: new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) }] } : it.extras;
          if (!order && !revs) return { ...it, extras };
          // A new delivery opens a fresh 7-day window and fresh rounds for what was just delivered
          const fresh = order ? Object.fromEntries(it.designer.map((f) => [f, 0])) : {};
          return {
            ...it,
            ...(order ? withFixes(it, it.designer) : {}),
            tier: order && it.pro?.tier ? it.pro.tier : it.tier,
            expert: order ? [...new Set([...it.expert, ...it.designer])] : it.expert,
            designer: [],
            pro: undefined,
            revising: [],
            // A revised part comes back as a new take, so it shows as changed in review
            regen: revs ? { ...it.regen, ...Object.fromEntries((it.revising ?? []).map((r) => [r.f, (it.regen?.[r.f] ?? 0) + 1])) } : it.regen,
            revRounds: { ...it.revRounds, ...fresh },
            proDeliveredAt: order ? Date.now() : it.proDeliveredAt,
            proUnreviewed: true,
            extras,
            status: "review",
          };
        }),
      /** Ask our team to change one Pro-made part: free, 2 rounds per part within 7 days of delivery. */
      requestRevision: (id: string, f: FixId, note: string) =>
        patchItems((it) => {
          if (it.id !== id) return null;
          const round = (it.revRounds?.[f] ?? 0) + 1;
          const due = new Date(Date.now() + 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
          return { ...it, revRounds: { ...it.revRounds, [f]: round }, revising: [...(it.revising ?? []).filter((r) => r.f !== f), { f, note, due, round }] };
        }),
      /**
       * Pro touch for one or more listings. Each listing locks until delivery: our team works from this exact version.
       * ListAI changes still waiting for review are approved first. The listing is frozen until delivery: nothing on it is
       * published or scheduled, so ListAI's and our team's work go live together in one publish (2026-12-06).
       */
      orderPro: (orders: { id: string; fs: FixId[]; credits: number }[], tier: Tier) => {
        spend(orders.reduce((a, o) => a + o.credits, 0));
        const at = Date.now();
        const due = new Date(at + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
        patchItems((it) => {
          const o = orders.find((x) => x.id === it.id);
          if (!o) return null;
          const status: Status = it.status === "review" || it.status === "approved" ? "approved" : "designer";
          // The ordered A+ tier waits in `pro` and applies on delivery, so the score never counts work not yet made
          return { ...it, designer: [...it.designer, ...o.fs], pro: { credits: o.credits, at, due, tier: o.fs.includes("aplus") ? tier : undefined }, status };
        });
      },
      /** Cancel before our team starts (within the first hour): full refund, and the listing unlocks. */
      cancelPro: (id: string, credits: number) => {
        addCredits(credits);
        patchItems((x) => (x.id === id ? { ...x, designer: [], pro: undefined, status: x.status === "designer" ? (x.live.length ? "live" : "new") : x.status } : null));
      },
      dismissRun: () => set({ run: "idle" }),

      approve: (ids: string[]) => patchItems((it) => (ids.includes(it.id) && it.status === "review" ? { ...it, status: "approved", proUnreviewed: false } : null)),
      /** Extras: credits now, delivered within 48 hours. The listing stays editable; the score doesn't move. */
      orderExtras: (id: string, items: Partial<Record<ExtraKind, number>>, credits: number, note: string) => {
        spend(credits);
        const due = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
        patchItems((it) => (it.id === id ? { ...it, extras: { delivered: it.extras?.delivered ?? [], order: { items, credits, due, note } } } : null));
      },
      /** Cancel extras before our team starts: full refund. */
      cancelExtras: (id: string, credits: number) => {
        addCredits(credits);
        patchItems((x) => (x.id === id ? { ...x, extras: { delivered: x.extras?.delivered ?? [] } } : null));
      },
      unapprove: (id: string) => patchItems((it) => (it.id === id && it.status === "approved" ? { ...it, status: "review" } : null)),
      regenerate: (id: string) => patchItems((it) => (it.id === id ? { ...it, variant: it.variant + 1 } : null)),

      /**
       * The seller's own photos arrived (upload, Drive, or Do My Shoot). ListAI checks them against Amazon's
       * image rules and retouches them for free; the listing goes to review like any other change.
       */
      /** Ask for photos in the Do My Shoot app; the request shows up there as a shoot for this listing. */
      requestShoot: (id: string, angles: number) => patchItems((it) => (it.id === id ? { ...it, shoot: { at: Date.now(), angles } } : null)),
      cancelShoot: (id: string) => patchItems((it) => (it.id === id && it.shoot ? { ...it, shoot: undefined } : null)),
      addPhotos: (ids: string[]) =>
        setState((s) => {
          const items = { ...s.items };
          ids.forEach((id) => {
            const it = items[id];
            if (!it || it.designer.length || !photosOf(s, id)) return;
            const a = assetsOf(s, id, true);
            const retouch = gainOf(applyFix(a, "angle"), "retouch") > 0 && !it.fixed.includes("retouch");
            items[id] = {
              ...it,
              shoot: undefined,
              ...withFixes(it, ["angle", ...(retouch ? (["retouch"] as FixId[]) : [])]),
              status: ["new", "live", "approved"].includes(it.status) ? "review" : it.status,
            };
          });
          return { ...s, items };
        }),
      /**
       * Asset actions on the product page. Every change waits for review and goes live with the next publish,
       * like any other change. Delete can be undone; regenerating and editing AI work is free.
       */
      /** Recreate an imported infographic or A+ as an editable ListAI version, next to the original. */
      remake: (id: string, part: Remakeable) =>
        patchItems((it) => (it.id === id && !it.designer.length && !it.remade?.[part] ? { ...it, remade: { ...(it.remade ?? {}), [part]: { original: true } }, status: changed(it.status) } : null)),
      /** Set (or clear, with undefined) the recreated version's state: delete the original, delete the new one, or undo either. */
      setRemade: (id: string, part: Remakeable, value: { original: boolean; live?: boolean } | undefined) =>
        patchItems((it) => {
          if (it.id !== id || it.designer.length) return null;
          const remade = { ...(it.remade ?? {}) };
          if (value) remade[part] = value;
          else delete remade[part];
          return { ...it, remade, status: changed(it.status) };
        }),
      removeAsset: (id: string, f: FixId) =>
        patchItems((it) => (it.id === id && !it.designer.length ? { ...it, drop: { ...(it.drop ?? {}), [f]: (it.drop?.[f] ?? 0) + 1 }, status: changed(it.status) } : null)),
      restoreAsset: (id: string, f: FixId) =>
        patchItems((it) => (it.id === id && (it.drop?.[f] ?? 0) > 0 ? { ...it, drop: { ...it.drop, [f]: it.drop![f]! - 1 } } : null)),
      regenAsset: (id: string, f: FixId) =>
        patchItems((it) =>
          it.id === id && !it.designer.length
            ? {
                ...it,
                regen: { ...(it.regen ?? {}), [f]: (it.regen?.[f] ?? 0) + 1 },
                // New wording replaces any edits to the old wording.
                ...(f === "title" ? { copy: undefined, edits: { ...(it.edits ?? {}), title: "", description: "", bullets: "" } } : {}),
                status: changed(it.status),
              }
            : null,
        ),
      /** The seller's own words for the title or description, or an AI edit of them. */
      setCopy: (id: string, field: "title" | "description", text: string, note: string) =>
        patchItems((it) => (it.id === id && !it.designer.length ? { ...it, copy: { ...(it.copy ?? {}), [field]: text }, edits: { ...(it.edits ?? {}), [field]: note }, status: changed(it.status) } : null)),
      /** The seller's own bullet points, or an AI edit of them. */
      setBullets: (id: string, bullets: string[], note: string) =>
        patchItems((it) => (it.id === id && !it.designer.length ? { ...it, copy: { ...(it.copy ?? {}), bullets }, edits: { ...(it.edits ?? {}), bullets: note }, status: changed(it.status) } : null)),
      /** Hidden search terms (Amazon's backend keyword field shoppers never see) and dismissed searches. */
      setKeyword: (id: string, k: string, change: "term" | "unterm" | "hide" | "unhide") =>
        patchItems((it) => {
          if (it.id !== id || it.designer.length) return null;
          const kw = { terms: [...(it.kw?.terms ?? [])], hidden: [...(it.kw?.hidden ?? [])] };
          if (change === "term" && !kw.terms.includes(k)) kw.terms.push(k);
          if (change === "unterm") kw.terms = kw.terms.filter((x) => x !== k);
          if (change === "hide" && !kw.hidden.includes(k)) kw.hidden.push(k);
          if (change === "unhide") kw.hidden = k === "*" ? [] : kw.hidden.filter((x) => x !== k);
          // Search terms are part of the listing on Amazon; dismissing a suggestion isn't.
          return { ...it, kw, status: change === "term" || change === "unterm" ? changed(it.status) : it.status };
        }),
      /** Product details and hidden search terms: the seller's edits (or ListAI's), waiting for review like any change. */
      setFacts: (id: string, patch: { details?: Record<string, string>; terms?: string | null; termsTake?: number }, note: string, slot: "details" | "terms") =>
        patchItems((it) => {
          if (it.id !== id || it.designer.length) return null;
          const facts = { ...(it.facts ?? {}) };
          if (patch.details) facts.details = { ...(facts.details ?? {}), ...patch.details };
          if (patch.terms === null) delete facts.terms;
          else if (patch.terms !== undefined) facts.terms = patch.terms;
          if (patch.termsTake !== undefined) facts.termsTake = patch.termsTake;
          return { ...it, facts, edits: { ...(it.edits ?? {}), [slot]: note }, status: changed(it.status) };
        }),
      /** Back to the wording the listing had on Amazon (undoable). */
      restoreCopy: (id: string) =>
        patchItems((it) =>
          it.id === id && !it.designer.length
            ? { ...it, copy: undefined, edits: { ...(it.edits ?? {}), title: "", description: "", bullets: "" }, drop: { ...(it.drop ?? {}), title: 1 }, status: changed(it.status) }
            : null,
        ),
      editAsset: (id: string, slot: string, note: string) =>
        patchItems((it) => (it.id === id && !it.designer.length ? { ...it, edits: { ...(it.edits ?? {}), [slot]: note }, status: changed(it.status) } : null)),
      /** Editor: apply one fix to one listing; the score moves straight away. */
      applyFix: (id: string, f: FixId, tier?: Tier) =>
        setState((s) => {
          const it = s.items[id];
          if (!it || it.designer.length) return s;
          // First run, lifestyle/A+ as before, or a redo of a run that landed below the benchmark (same rule as
          // openOf), so every "Fix with ListAI" shown actually does something. (2026-12-06)
          const worth = !it.fixed.includes(f) || f === "lifestyle" || f === "aplus" || !!assetsOf(s, id, true).loss[f];
          if (!worth) return s;
          const next: Item = { ...it, ...withFixes(it, [f]), tier: f === "aplus" && tier ? tier : it.tier, status: ["new", "live", "approved", "designer"].includes(it.status) ? "review" : it.status };
          return { ...s, items: { ...s.items, [id]: next } };
        }),

      /** Publish now: the given approved listings (default: every approved one). Leaves the schedule. */
      startPublish: (only?: string[]) =>
        setState((s) => {
          const items = { ...s.items };
          const ids: string[] = [];
          for (const id in items)
            if (publishable(items[id]) && (!only || only.includes(id))) {
              items[id] = { ...items[id], status: "publishing" };
              ids.push(id);
            }
          return { ...s, items, publish: "running", publishIds: ids, publishFrom: catalogueScore(s), scheduled: s.scheduled.filter((id) => !ids.includes(id)) };
        }),
      /** Tonight, 2:00 AM: nothing goes to Amazon until then; the listings stay approved and show "Scheduled". */
      schedulePublish: (ids: string[]) => set((s) => ({ scheduled: [...new Set([...s.scheduled, ...ids])] })),
      cancelSchedule: () => set({ scheduled: [] }),
      tickPublish: (n: number) =>
        setState((s) => {
          const items = { ...s.items };
          const queue = Object.values(items)
            .filter((it) => it.status === "publishing")
            .slice(0, n);
          let rejected = s.rejected;
          queue.forEach((it) => {
            // Amazon rejects listings with a problem Dresma couldn't fix on its own (rejections.ts).
            // A problem the seller already fixed before publishing (see riskyOpen) doesn't get rejected.
            const reject = issuesFor(it.id).some((i) => !it.resolved?.[i.id]) && !it.resubmitted;
            if (reject) rejected = true;
            items[it.id] = reject
              ? { ...it, status: "error" }
              : {
                  ...it,
                  status: it.designer.length ? "designer" : "live",
                  draft: false,
                  live: [...it.live, ...it.fixed],
                  liveTier: it.tier,
                  // A draft's first publish has no earlier version on Amazon to go back to
                  prev: it.draft ? undefined : snapshot(it),
                  liveDrop: it.drop,
                  lv: it.variant,
                  fixed: [],
                  // Recreated versions are now on Amazon. Amazon keeps one A+ per listing, so the original A+ is gone
                  ...(it.remade
                    ? {
                        remade: {
                          ...(it.remade.infographic ? { infographic: { ...it.remade.infographic, live: true } } : {}),
                          ...(it.remade.aplus ? { aplus: { original: false, live: true } } : {}),
                        },
                      }
                    : {}),
                };
          });
          const left = Object.values(items).some((it) => it.status === "publishing");
          const next = { ...s, items, rejected, publish: left ? ("running" as const) : ("done" as const) };
          if (!left) {
            const went = s.publishIds.filter((id) => items[id].status !== "error");
            const created = went.filter((id) => s.items[id].draft).length;
            const updated = went.length - created;
            const parts = [updated && `${updated} improved listing${updated > 1 ? "s" : ""}`, created && `${created} new listing${created > 1 ? "s" : ""}`].filter(Boolean);
            next.log = [{ text: `Published ${parts.join(" and ")}`, from: s.publishFrom, to: catalogueScore(next) }, ...s.log];
          }
          return next;
        }),
      /** Record (or undo, with null) how the seller fixed one of Amazon's issues. */
      resolveIssue: (id: string, issueId: string, r: Resolution | null) =>
        setState((s) => {
          const it = s.items[id];
          const resolved = { ...(it.resolved ?? {}) };
          if (r) resolved[issueId] = r;
          else delete resolved[issueId];
          return { ...s, items: { ...s.items, [id]: { ...it, resolved } } };
        }),
      /** Every issue fixed: send the listing back to Amazon, which accepts it. */
      /** Put Amazon back to the version before the latest publish (see rolledBack). */
      rollBack: (id: string, name: string) =>
        setState((s) => {
          const it = s.items[id];
          if (!canRollBack(it)) return s;
          const next = { ...s, items: { ...s.items, [id]: rolledBack(it) }, scheduled: s.scheduled.filter((x) => x !== id) };
          next.log = [{ text: `Rolled back ${name} to the version before ${it.prev!.at}`, from: catalogueScore(s), to: catalogueScore(next) }, ...s.log];
          return next;
        }),
      resubmit: (id: string, name: string) =>
        setState((s) => {
          const it = s.items[id];
          const items = { ...s.items, [id]: { ...it, resubmitted: true, status: (it.designer.length ? "designer" : "live") as Status, draft: false, live: [...it.live, ...it.fixed],
                  liveTier: it.tier, liveDrop: it.drop, lv: it.variant, fixed: [], prev: it.draft ? undefined : snapshot(it) } };
          const next = { ...s, items };
          next.log = [{ text: `Amazon accepted ${name} after your fix`, from: catalogueScore(s), to: catalogueScore(next) }, ...s.log];
          return next;
        }),
      dismissPublish: () => set({ publish: "idle", publishIds: [] }),
      dismissLog: () => set((s) => ({ seenLog: s.log.length, publish: s.publish === "done" ? "idle" : s.publish })),

      /** New listings from Seller Central, photos or a spreadsheet. */
      addListings: (list: NewListing[], logText?: string) =>
        setState((s) => {
          const items = { ...s.items };
          const start = { ...s.start };
          const at = Object.keys(items).length;
          list.forEach(({ p, source, draft, assets, sku }, i) => {
            const index = at + i;
            items[p.id] = newItem(p.id, index, p.name, source, { draft, sku, isNew: true });
            start[p.id] = assets ?? assetsFor(p, index);
          });
          const next = { ...s, items, start, extra: [...list.map((l) => l.p), ...s.extra] };
          if (logText) next.log = [{ text: logText, from: catalogueScore(s), to: catalogueScore(next) }, ...s.log];
          return next;
        }),

      /** Apply what changed on Seller Central since the last sync. */
      applySync: (c: { edited: { id: string; note: string; assets: Assets }[]; added: NewListing[]; removed: string[]; conflict?: { id: string; keep: "dresma" | "amazon" } }) =>
        setState((s) => {
          const items = { ...s.items };
          const start = { ...s.start };
          c.edited.forEach(({ id, note, assets }) => {
            start[id] = assets;
            items[id] = { ...items[id], changedOnAmazon: note };
          });
          c.removed.forEach((id) => (items[id] = { ...items[id], archived: true }));
          if (c.conflict?.keep === "amazon") {
            const it = items[c.conflict.id];
            items[c.conflict.id] = { ...it, fixed: [], status: it.live.length ? "live" : "new", changedOnAmazon: "Kept Amazon's version" };
          } else if (c.conflict) {
            items[c.conflict.id] = { ...items[c.conflict.id], changedOnAmazon: "Edited on Amazon · your Dresma changes kept" };
          }
          const at = Object.keys(items).length;
          c.added.forEach(({ p, source }, i) => {
            items[p.id] = newItem(p.id, at + i, p.name, source, { isNew: true });
            start[p.id] = assetsFor(p, at + i);
          });
          const next = { ...s, items, start, extra: [...c.added.map((a) => a.p), ...s.extra], syncs: s.syncs + 1 };
          const bits = [c.added.length && `${c.added.length} new`, c.edited.length && `${c.edited.length} edited`, c.removed.length && `${c.removed.length} removed`].filter(Boolean);
          next.log = [{ text: `Synced with Seller Central: ${bits.join(", ")}`, from: catalogueScore(s), to: catalogueScore(next) }, ...s.log];
          return next;
        }),
      markSynced: () => set((s) => ({ syncs: s.syncs + 1 })),
    }),
    [set, patchItems, spend, addCredits],
  );

  // A scheduled listing that's edited goes back to review and leaves the schedule; approving it again doesn't
  // quietly put it back on tonight's run (adjusted during render, like the first import).
  if (state.scheduled.some((id) => !publishable(state.items[id])))
    setState((s) => ({ ...s, scheduled: s.scheduled.filter((id) => publishable(s.items[id])) }));

  // Simulated background jobs: generation and publishing keep running wherever the user goes.
  const { tickRun, tickPublish } = actions;
  useEffect(() => {
    if (state.run !== "running") return;
    const t = setInterval(() => tickRun(2), 140);
    return () => clearInterval(t);
  }, [state.run, tickRun]);
  useEffect(() => {
    if (state.publish !== "running") return;
    const t = setInterval(() => tickPublish(3), 220);
    return () => clearInterval(t);
  }, [state.publish, tickPublish]);

  // Mirror published scores onto the homepage's catalogue health (only while on Home).
  const liveMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const id in state.items) m[id] = liveOf(state, id);
    return m;
  }, [state]);
  const { setScores } = shell;
  const onHome = shell.state.screen === "home";
  useEffect(() => {
    if (onHome && Object.keys(liveMap).length) setScores(liveMap);
  }, [onHome, liveMap, setScores]);

  return { state, products, shell, ...helpers, ...actions };
}

type Flow = ReturnType<typeof useFlowValue>;
const FlowContext = createContext<Flow | null>(null);

export function FlowProvider({ children }: { children: ReactNode }) {
  const value = useFlowValue();
  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}

export function useFlow() {
  const f = useContext(FlowContext);
  if (!f) throw new Error("useFlow outside FlowProvider");
  return f;
}
