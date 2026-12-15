"use client";

import Image from "next/image";
import { FadeImage } from "./fade-image";
import { useEffect, useRef, useState } from "react";
import { CursorHint } from "./cursor-hint";
import { AmazonTrigger } from "./amazon-overlay";
import { catalog, catalogProducts } from "@/prototype/marketplace/flow/catalog";
import { applyFix, assetsFor, CAP, fixOrder, gainOf, partScore, parts, scoreOf as assetScore, type Assets, type FixId } from "@/prototype/marketplace/flow/data";

/*
 * Lab only: the Amazon Listing section's demo. It plays by itself, with no buttons, so it never competes with the
 * section's links: the scored catalogue rises in, then the listing card; two weak listings are fixed by AI one at a
 * time, each waits for the seller's approval, and its score in the catalogue turns green; a third is with Pro touch
 * (the in-house team). Then the listing card sinks away, then the catalogue, and it starts over.
 * AI does only what it does in the prototype: retouching, title, lifestyle, infographic and Basic A+. Product angles
 * need the seller's photos, and a video or Premium A+ only Pro touch, so a fixed listing lands at 72, not 97.
 * Products, images, the seven parts and each listing's starting breakdown come from the prototype itself
 * (catalog.ts and assetsFor in data.ts), so the numbers match what visitors see when they open it.
 */

const IDS = ["p2", "p6", "p4", "p21", "p9"];
const products = catalogProducts();
const ITEMS = IDS.map((id) => {
  const i = catalog.findIndex((c) => c.id === id);
  const c = catalog[i];
  const start = assetsFor({ ...products[i], hero: false }, i);
  const base = Object.fromEntries(parts.map((p) => [p.id, partScore(start, p.id)])) as Record<FixId, number>;
  const who = c.audience === "Men" ? "Men’s" : c.audience === "Women" ? "Women’s" : "Kids’";
  // What AI can fix here, in the prototype's order, and where that leaves the score.
  let a: Assets = start;
  const ai: FixId[] = [];
  for (const f of fixOrder) {
    if (f === "angle" || f === "video" || gainOf(a, f, "basic") <= 0) continue;
    a = applyFix(a, f, "basic");
    ai.push(f);
  }
  return {
    ai,
    aiScore: assetScore(a),
    id,
    c,
    start,
    base,
    score: Math.min(CAP, parts.reduce((t, p) => t + base[p.id], 0)),
    before: c.short,
    after: `${who} ${c.name}, ${c.fabric}, ${c.fit} – ${c.color}`,
  };
});
type Item = (typeof ITEMS)[number];

/** The two listings AI fixes, and the one already with Pro touch (our in-house team). */
const QUEUE = ["p2", "p4"];
const PRO = "p6";
/** Parts AI can't finish, and who can. */
const OWNER: Partial<Record<FixId, string>> = { angle: "Your photos", video: "Pro touch", aplus: "Pro touch" };

type Phase = "hidden" | "catalogue" | "open" | "fixing" | "review" | "approved" | "rest" | "out";
type Snap = { phase: Phase; rows: number; q: number; fixed: FixId[]; published: string[] };

/**
 * The whole loop as one timeline of steps, each held for `ms`. Playing just moves a clock along it, so pausing,
 * resuming and the progress line all read from the same place.
 */
const TIMELINE: { ms: number; s: Snap }[] = (() => {
  const out: { ms: number; s: Snap }[] = [];
  const base = { phase: "hidden" as Phase, rows: IDS.length, q: 0, fixed: [] as FixId[], published: [] as string[] };
  // In: the catalogue rises with every row and score already in it, then the listing card follows.
  out.push({ ms: 300, s: base });
  let pub: string[] = [];
  let lastTodo: FixId[] = [];
  out.push({ ms: 900, s: { ...base, phase: "catalogue" } });
  QUEUE.forEach((id, q) => {
    const todo = ITEMS.find((x) => x.id === id)!.ai;
    lastTodo = todo;
    const at = { rows: IDS.length, q, published: pub };
    // Later listings: the catalogue moves, then the card changes (about 0.85s), then fixing starts.
    out.push({ ms: q === 0 ? 700 : 1100, s: { ...at, phase: "open", fixed: [] } });
    todo.forEach((_, k) => out.push({ ms: k === todo.length - 1 ? 500 : 300, s: { ...at, phase: "fixing", fixed: todo.slice(0, k + 1) } }));
    out.push({ ms: 1500, s: { ...at, phase: "review", fixed: todo } });
    pub = [...pub, id];
    out.push({ ms: 1100, s: { ...at, phase: "approved", fixed: todo, published: pub } });
  });
  // Out, in reverse: the listing card sinks away first (keeping what it showed), then the catalogue.
  const end = { rows: IDS.length, q: QUEUE.length - 1, fixed: lastTodo, published: pub };
  out.push({ ms: 800, s: { ...end, phase: "rest" } });
  out.push({ ms: 900, s: { ...end, phase: "out" } });
  return out;
})();
const TOTAL = TIMELINE.reduce((t, x) => t + x.ms, 0);
const SCORED_AT = TIMELINE.findIndex((x) => x.s.phase === "catalogue");
const stepAt = (t: number) => {
  let acc = 0;
  for (let i = 0; i < TIMELINE.length; i++) {
    acc += TIMELINE[i].ms;
    if (t < acc) return i;
  }
  return TIMELINE.length - 1;
};
const startOf = (i: number) => TIMELINE.slice(0, i).reduce((t, x) => t + x.ms, 0);

/** Each listing fully fixed: what the outgoing card keeps showing while it fades. */
const DONE = Object.fromEntries(ITEMS.map((x) => [x.id, x.ai])) as Record<string, FixId[]>;

const tone = (s: number) => (s >= 70 ? "bg-[#e4f6ed] text-[#0b7649]" : s >= 35 ? "bg-[#fbf0dc] text-[#8a5a12]" : "bg-[#fbe6e1] text-[#b03a26]");

export function CatalogueDemo() {
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0); // ms into the loop
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const clock = useRef(0);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    // Reduced motion: start paused on the scored catalogue; the visitor can still press play.
    // Read here, not in useState: the server can't know it, and a different first render would mismatch.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of the user's setting after hydration
      setPlaying(false);
      clock.current = startOf(SCORED_AT);
      setT(clock.current);
    }
    return () => io.disconnect();
  }, []);

  // The clock: runs only while playing and on screen. The progress line follows it every frame;
  // React only re-renders when the step changes.
  useEffect(() => {
    if (!playing || !inView) return;
    let raf = 0;
    let last = performance.now();
    let step = stepAt(clock.current);
    const tick = (now: number) => {
      clock.current = (clock.current + (now - last)) % TOTAL;
      last = now;
      if (bar.current) bar.current.style.transform = `scaleX(${clock.current / TOTAL})`;
      const s = stepAt(clock.current);
      if (s !== step) {
        step = s;
        setT(clock.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView]);
  useEffect(() => {
    if (bar.current) bar.current.style.transform = `scaleX(${clock.current / TOTAL})`;
  }, [t]);

  const { phase, rows, q, fixed, published } = TIMELINE[stepAt(t)].s;
  const cur = ITEMS.find((x) => x.id === QUEUE[q])!;

  const showCard = phase === "open" || phase === "fixing" || phase === "review" || phase === "approved";
  const showCatalogue = phase !== "hidden" && phase !== "out";

  // Product change, in order: the catalogue's highlight slides to the next row first (0.35s), then the listing
  // card's content fades out, swaps and fades back in, so the card reads as following the catalogue.
  const [cardId, setCardId] = useState(cur.id);
  const [fading, setFading] = useState(false);
  // Card hidden (start of the loop): swap at once, during render (React's pattern for state that follows props).
  if (!showCard && cur.id !== cardId) setCardId(cur.id);
  useEffect(() => {
    if (cur.id === cardId || !showCard) return;
    const out = window.setTimeout(() => setFading(true), 350);
    const swap = window.setTimeout(() => {
      setCardId(cur.id);
      setFading(false);
    }, 350 + 250);
    return () => {
      window.clearTimeout(out);
      window.clearTimeout(swap);
    };
  }, [cur.id, cardId, showCard]);
  const card = ITEMS.find((x) => x.id === cardId)!;
  const scoreOf = (x: Item) => (published.includes(x.id) ? x.aiScore : x.score);
  const avg = Math.round(ITEMS.reduce((t, x) => t + scoreOf(x), 0) / ITEMS.length);

  return (
    <div ref={root} className="relative flex flex-col gap-4 lg:block lg:h-full" aria-label="Amazon Listing demo">
      {/* Catalogue: behind, on the left */}
      <div
        className={`overflow-hidden rounded-xl border border-white/10 bg-white transition-[opacity,translate] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none lg:absolute lg:top-12 lg:left-[calc(50%-425px)] lg:w-[330px] lg:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] ${
          showCatalogue ? "translate-y-0 opacity-100" : "lg:translate-y-10 lg:opacity-0"
        }`}
      >
        <div className="border-b border-line px-5 py-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium">Catalogue</span>
            <span className="text-muted">{`${published.length} of ${QUEUE.length} fixed`}</span>
          </div>
          <p className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-tight tabular-nums transition-all">{avg}</span>
            <span className="text-[11px] text-muted">average listing score</span>
          </p>
        </div>
        {/* One highlight that slides between rows; it moves first and the listing card follows (two rows lit at once read as a flicker).
            Rows keep clear of the right edge on desktop, where the listing card overlaps them, so every score shows. */}
        <ul className="relative">
          <span
            aria-hidden
            className={`absolute inset-x-0 top-0 h-[52px] bg-surface transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none ${showCard ? "opacity-100" : "opacity-0"}`}
            style={{ translate: `0 ${ITEMS.findIndex((x) => x.id === cur.id) * 52}px` }}
          >
            <span className="absolute inset-y-0 left-0 w-0.5 bg-foreground" />
          </span>
          {ITEMS.map((x, i) => {
            const on = showCard && x.id === cur.id;
            const pub = published.includes(x.id);
            return (
              <li
                key={x.id}
                className={`relative flex h-[52px] items-center gap-3 border-b border-line/70 px-5 last:border-b-0 lg:pr-[60px] ${i < rows ? "" : "opacity-0"}`}
              >
                <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-surface">
                  <FadeImage src={`/prototype/marketplace/items/${x.id}/main.webp`} alt="" fill sizes="36px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{x.c.short}</span>
                  <span className="block text-[11px] text-muted">
                    {pub ? (
                      "Published"
                    ) : on ? (
                      phase === "review" ? "Waiting for approval" : "Fixing with AI"
                    ) : x.id === PRO ? (
                      <>
                        <span className="rounded-sm bg-[#fbf0dc] px-1 py-px font-medium text-[#8a5a12]">Pro touch</span> · ready in 48h
                      </>
                    ) : (
                      x.c.sub
                    )}
                  </span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors duration-700 ${tone(scoreOf(x))} relative`}>
                  {scoreOf(x)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Listing: in front, on the right, overlapping the catalogue */}
      <div
        className={`transition-[opacity,translate] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] lg:absolute lg:top-[108px] lg:left-[calc(50%-135px)] lg:w-[560px] ${
          showCard ? "translate-y-0 opacity-100" : "lg:pointer-events-none lg:translate-y-10 lg:opacity-0"
        }`}
      >
        {/* The card stays mounted (rebuilding it made the frame flash white between products); only its content fades. */}
        <ListingCard it={card} fixed={card.id === cur.id ? fixed : DONE[card.id]} phase={card.id === cur.id ? phase : "approved"} fading={fading} />
      </div>

      {/* Every product's images load up front, so the next listing never opens on empty frames. */}
      <div aria-hidden className="pointer-events-none absolute size-px overflow-hidden opacity-0">
        {ITEMS.filter((x) => QUEUE.includes(x.id)).flatMap((x) =>
          ["main", "back", "model", "life", "features"].map((r) => (
            <Image key={x.id + r} src={`/prototype/marketplace/items/${x.id}/${r}.webp`} alt="" width={30} height={30} sizes={r === "main" ? "150px" : "30px"} loading="eager" />
          )),
        )}
      </div>

      {/* The whole demo opens the working prototype over the page (computers); a very light line at the top centre says so, on hover or keyboard focus. */}
      <AmazonTrigger className="group/hint absolute inset-0 z-10 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
        <CursorHint label="Click to try the prototype" color="text-white/90" />
      </AmazonTrigger>

      {/* Controls: a hairline that fills over the whole loop, and play / pause (above the link, so pausing doesn't open it) */}
      <div className="relative z-20 flex items-center gap-3 lg:absolute lg:inset-x-6 lg:bottom-4">
        <span aria-hidden className="relative h-px flex-1 overflow-hidden bg-white/10">
          <span ref={bar} className="absolute inset-0 origin-left bg-white/45" style={{ transform: "scaleX(0)" }} />
        </span>
        <button
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause the demo" : "Play the demo"}
          className="grid size-7 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {playing ? (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden fill="currentColor"><rect x="1.5" y="1" width="2.4" height="8" rx="0.6" /><rect x="6.1" y="1" width="2.4" height="8" rx="0.6" /></svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden fill="currentColor"><path d="M2.5 1.2v7.6a.5.5 0 0 0 .76.43l6.1-3.8a.5.5 0 0 0 0-.86l-6.1-3.8a.5.5 0 0 0-.76.43Z" /></svg>
          )}
        </button>
      </div>
    </div>
  );
}

function ListingCard({ it, fixed, phase, fading }: { it: Item; fixed: FixId[]; phase: Phase; fading: boolean }) {
  // The listing as it stands after the fixes so far, scored exactly as the prototype scores it.
  const a = fixed.reduce<Assets>((x, f) => applyFix(x, f, "basic"), it.start);
  const score = assetScore(a);
  const done = phase === "review" || phase === "approved" || phase === "rest" || phase === "out";
  const shown = useCountUp(score, it.id);
  const fade = `transition-opacity duration-250 motion-reduce:transition-none ${fading ? "opacity-0" : "opacity-100"}`;
  const img = (r: string) => `/prototype/marketplace/items/${it.id}/${r}.webp`;
  const gallery = [
    { r: "main", on: true, label: "Main" },
    { r: "back", on: a.angles >= 2, label: "Back" },
    { r: "model", on: a.angles >= 3, label: "On model" },
    { r: "life", on: a.lifestyle > 0, label: "Lifestyle" },
    { r: "features", on: a.infographic > 0, label: "Infographic" },
  ];

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.08)] [--score:#21a366]">
      <div className="flex items-center justify-between border-b border-line px-6 py-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-40 motion-reduce:hidden" />
            <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
          </span>
          Live · Amazon Listing
        </span>
        <span className={`truncate pl-3 ${fade}`}>{it.c.short}</span>
      </div>

      <div className={`grid gap-6 px-6 py-5 sm:grid-cols-[150px_minmax(0,1fr)] ${fade}`}>
        <div>
          <div className="relative mx-auto aspect-square w-1/2 overflow-hidden rounded-lg bg-surface sm:w-[150px]">
            <FadeImage src={img("main")} alt={`${it.c.color} ${it.c.name}`} fill sizes="150px" className="object-cover" />
          </div>
          <ul className="mt-1.5 grid grid-cols-5 gap-1" aria-label="Listing images">
            {gallery.map((g) => (
              <li
                key={g.r}
                className={`relative flex aspect-square items-center justify-center overflow-hidden rounded border transition-all duration-500 ${g.on ? "border-line" : "border-dashed border-[#7c838d] bg-surface text-[#6b7280]"}`}
              >
                {g.on ? (
                  <FadeImage src={img(g.r)} alt={g.label} fill sizes="30px" className="object-cover" />
                ) : (
                  <>
                    {/* A product angle only the seller's own photos can fill (AI doesn't make these): a camera, not a blank. */}
                    {(g.r === "back" || g.r === "model") && <CameraIcon />}
                    <span className="sr-only">{g.r === "back" || g.r === "model" ? `${g.label}: your photo still to come` : `${g.label}: missing`}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-snug font-medium">{a.text === 2 ? it.after : it.before}</p>
        </div>

        <div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] text-muted">Listing score</p>
              <p className="mt-0.5 text-3xl font-semibold tracking-tight tabular-nums">
                {shown}
                <span className="text-sm font-normal text-muted"> / {CAP}</span>
              </p>
            </div>
            <Ring value={shown} />
          </div>
          {/* Keyed by product, so a new listing's bars start at its own values instead of shrinking from the last one's. */}
          <ul key={it.id} className="mt-2.5 space-y-1.5">
            {parts.map((p) => {
              const v = partScore(a, p.id);
              const owner = done && v < p.max ? OWNER[p.id] : undefined;
              return (
                <li key={p.id} className="text-[11px]">
                  <div className="flex justify-between">
                    <span className={v === p.max ? "text-foreground" : "text-muted"}>
                      {p.label}
                      {/* What AI leaves for the seller's photos or for Pro touch, once its draft is ready. */}
                      {owner && <span className="ml-1.5 rounded-sm bg-[#fbf0dc] px-1 py-px text-[10px] font-medium text-[#8a5a12]">{owner}</span>}
                    </span>
                    <span className="text-muted tabular-nums">
                      {v}/{p.max}
                    </span>
                  </div>
                  <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-[var(--score)] transition-[width] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none" style={{ width: `${(v / p.max) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Status, not buttons: the demo runs by itself. No aria-live: it loops every ~15s, and a screen reader would
          announce it forever. */}
      <div className={`flex min-h-10 items-center gap-2 border-t border-line bg-background/60 px-6 py-3 text-[11px] ${fade}`}>
        {(phase === "open" || phase === "fixing") && (
          <>
            <span className="size-1.5 animate-pulse rounded-full bg-foreground motion-reduce:animate-none" />
            <span className="text-muted">AI is drafting what’s missing…</span>
          </>
        )}
        {phase === "review" && (
          <>
            <span className="size-1.5 rounded-full bg-[#c98a1b]" />
            <span className="text-muted">Draft ready. Nothing goes live until the seller approves.</span>
          </>
        )}
        {phase === "approved" && <span className="text-brand">✓ Approved by the seller · published to Amazon</span>}
      </div>
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden className="-rotate-90">
      <circle cx="20" cy="20" r={r} fill="none" stroke="var(--surface)" strokeWidth="3.5" />
      <circle cx="20" cy="20" r={r} fill="none" stroke="var(--score)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / CAP)} />
    </svg>
  );
}

/** Counts towards the target over ~0.65s, easing out (time-based, so it keeps pace when frames are throttled). */
function useCountUp(target: number, key: string) {
  const [n, setN] = useState(target);
  const from = useRef(target);
  const lastKey = useRef(key);
  useEffect(() => {
    // A different listing: show its score straight away rather than counting down from the last one.
    if (key !== lastKey.current) {
      lastKey.current = key;
      setN(target);
      return;
    }
    from.current = n;
    const start = performance.now();
    const id = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / 650);
      const e = 1 - Math.pow(1 - t, 3); // ease-out
      setN(Math.round(from.current + (target - from.current) * e));
      if (t === 1) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, key]);
  return n;
}

function CameraIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h1.6l1.1-1.5h3.6L10.9 4h1.6A1.5 1.5 0 0 1 14 5.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />
      <circle cx="8" cy="8.4" r="2.3" />
    </svg>
  );
}
