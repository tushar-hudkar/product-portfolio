"use client";

/**
 * Insights (2026-11-30): "from fixing to growing". A side panel, opened on purpose, so the product page stays about
 * improving the listing. Two levels: one listing (product page header) and the whole catalogue (the Insights strip at the top of Amazon Listing).
 * The prototype is the manager's view; roles live in account settings.
 * Believability: every number carries its source and window, numbers add up (see insights.ts), forecasts are
 * ranges with the method stated, changes are "after", never "because of".
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BarChart3, ChevronRight, Eye, Download, Lock, Star, ThumbsDown, ThumbsUp } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { Spinner } from "../core/components/controls";
import { Drawer, Modal } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { itemFor } from "./catalog";
import { kitOf, partLabel, scoreOf, titlesFor } from "./data";
import { useFlow } from "./store";
import { buildReportPdf, saveFile } from "./report-pdf";
import { change, DATA_UP_TO, inr, insightsFor, MONTHS, num, PREV_WINDOW, seasonAhead, WINDOW, type ListingInsights, type Period } from "./insights";

type Flow = ReturnType<typeof useFlow>;

/** The title shoppers see now (the seller's words, else the generated or original title). */
function titleOf(flow: Flow, id: string) {
  const p = flow.product(id);
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const t = titlesFor(p, it.index, it.regen?.title ?? 0, kitOf(flow.brandOf(id)).name);
  return it.copy?.title ?? (a.text === 2 ? t.after : t.before);
}

/** Live on Amazon and selling: drafts have no sales. */
const onAmazon = (flow: Flow, id: string) => !!flow.state.items[id] && !flow.state.items[id].draft;

function dataFor(flow: Flow, id: string): ListingInsights {
  const p = flow.product(id);
  const it = flow.state.items[id];
  return insightsFor(p.name, it.index, scoreOf(flow.startAssets(id)), titleOf(flow, id), p.highInventory);
}

/* ── Building blocks ── */

function Section({ title, source, children }: { title: string; source?: string; children: ReactNode }) {
  return (
    <section className="pmb-ins__sec">
      <div className="pmb-ins__head">
        <h3 className="pm-title-sm">{title}</h3>
        {source && <span className="pm-caption pmb-ins__src">{source}</span>}
      </div>
      {children}
    </section>
  );
}

function Delta({ now, prev, label = "vs previous 30 days" }: { now: number; prev: number; label?: string }) {
  const d = change(now, prev);
  const flat = Math.abs(d) < 1;
  return (
    <span className={cx("pmb-ins__delta", !flat && (d > 0 ? "is-up" : "is-down"))}>
      {flat ? null : d > 0 ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
      {flat ? "No change" : `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(0)}%`}
      <span className="pm-sr-only"> {label}</span>
    </span>
  );
}

function Stats({ now, prev }: { now: Period; prev: Period }) {
  const tiles: { label: string; value: string; n: number; p: number }[] = [
    { label: "Revenue", value: inr(now.revenue), n: now.revenue, p: prev.revenue },
    { label: "Units ordered", value: num(now.units), n: now.units, p: prev.units },
    { label: "Sessions", value: num(now.sessions), n: now.sessions, p: prev.sessions },
    { label: "Unit session %", value: `${now.conversion.toFixed(1)}%`, n: now.conversion, p: prev.conversion },
  ];
  return (
    <>
      <dl className="pmb-ins__stats">
        {tiles.map((t) => (
          <div key={t.label} className="pmb-ins__stat">
            <dt>{t.label}</dt>
            <dd>
              <span className="pmb-ins__num">{t.value}</span>
              <Delta now={t.n} prev={t.p} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="pm-caption">
        {WINDOW}, compared with {PREV_WINDOW}. Unit session % is units ordered ÷ sessions.
      </p>
    </>
  );
}

function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="pmb-kv">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The last 12 months of searches, oldest first (Dec '25 → Nov '26). Last year's Dec–Jan, which the forecast for
 *  the next 60 days is based on, are the darker bars; neutral otherwise. */
function SeasonBars({ months, nowIdx, label }: { months: number[]; nowIdx: number; label: string }) {
  const max = Math.max(...months);
  const order = Array.from({ length: 12 }, (_, k) => (nowIdx + 1 + k) % 12);
  const basis = [(nowIdx + 1) % 12, (nowIdx + 2) % 12];
  return (
    <figure className="pmb-ins__season">
      <div className="pmb-ins__bars" role="img" aria-label={label}>
        {order.map((i) => (
          <span key={i} className={cx("pmb-ins__bar", basis.includes(i) && "is-ahead", i === nowIdx && "is-now")}>
            <span style={{ height: `${Math.round((months[i] / max) * 100)}%` }} />
            <small>{MONTHS[i][0]}</small>
          </span>
        ))}
      </div>
      <figcaption className="pmb-ins__years" aria-hidden="true">
        <span>Dec 2025</span>
        <span>Nov 2026</span>
      </figcaption>
    </figure>
  );
}

/** Your price on the range of similar listings' public prices. */
function PriceRange({ price, low, high }: { price: number; low: number; high: number }) {
  const min = Math.min(low, price) * 0.9;
  const max = Math.max(high, price) * 1.1;
  const at = (x: number) => `${((x - min) / (max - min)) * 100}%`;
  return (
    <div className="pmb-ins__range" aria-hidden="true">
      <span className="pmb-ins__rangebar" style={{ left: at(low), width: `calc(${at(high)} - ${at(low)})` }} />
      <span className="pmb-ins__rangedot" style={{ left: at(price) }} />
    </div>
  );
}

/* ── Listing Insights ── */

function ListingView({ id }: { id: string }) {
  const flow = useFlow();
  const it = flow.state.items[id];
  const d = dataFor(flow, id);
  const live = it.live.filter((f, i, xs) => xs.indexOf(f) === i);
  const waiting = it.status === "review" || it.status === "approved" || it.status === "designer";

  return (
    <div className="pmb-ins">
      <Section title="Last 30 days" source="Seller Central · Business reports">
        <Stats now={d.now} prev={d.prev} />
        <KV rows={[["Best Sellers Rank", `#${num(d.rank)} in ${d.sub}`]]} />
      </Section>

      <Section title="After ListAI's changes">
        {live.length > 0 ? (
          <>
            <p className="pmb-ins__text">
              Published Nov 30: {live.map((f) => partLabel(f).toLowerCase()).join(", ")}. First comparison on <strong>Dec 14</strong>, after 14 days of sales.
            </p>
            <p className="pm-caption">We&apos;ll compare sessions, unit session % and units for the 14 days before and after, next to similar listings you didn&apos;t change, so a seasonal rise isn&apos;t counted as a gain.</p>
          </>
        ) : (
          <p className="pmb-ins__text">{waiting ? "Changes are ready but not published yet. The comparison starts 14 days after they go live." : "No ListAI changes on Amazon yet. Once you publish, we compare the 14 days before and after."}</p>
        )}
      </Section>

      <Section title="Price & stock" source="Seller Central · today">
        <p className="pmb-offer__price">
          <span className="pmb-offer__now">{inr(d.price)}</span>
          <s className="pmb-offer__mrp">
            <span className="pm-sr-only">MRP </span>
            {inr(d.mrp)}
          </s>
          <span className="pmb-offer__off">{Math.round((1 - d.price / d.mrp) * 100)}% off</span>
        </p>
        <KV
          rows={[
            ["Stock", d.stock < 10 ? <span className="pmb-offer__low">{d.stock} units · low</span> : `${d.stock} units`],
            ["Days of stock", d.stockOut ? `About ${Math.round(d.stock / d.daily)} days at ${d.daily.toFixed(1)} a day` : "No sales in 30 days"],
            ["Fulfilment", d.fulfilment],
            ["Buy Box share", `${d.buyBox}%`],
            ["Package", `${d.pack.dims} · ${d.pack.grams} g`],
            ["Amazon fees per unit", `About ${inr(d.fees.total)}`],
          ]}
        />
        <p className="pm-caption">
          Fees: referral {d.fees.referralPct}% ({inr(d.fees.referral)}) + {d.fees.fulfilmentLabel} {inr(d.fees.fulfilment)} + closing {inr(d.fees.closing)}. An estimate from Amazon.in&apos;s fee schedule; Seller Central has the exact amounts.
        </p>
      </Section>

      <Section title="Search" source="Brand Analytics · Nov">
        <div className="pmb-ins__tablewrap">
          <table className="pmb-ins__table">
            <thead>
              <tr>
                <th scope="col">Search term</th>
                <th scope="col">Searches / month</th>
                <th scope="col">Your clicks</th>
                <th scope="col">Your sales</th>
              </tr>
            </thead>
            <tbody>
              {d.queries.map((q) => (
                <tr key={q.q}>
                  <th scope="row">
                    {q.q}
                    {!q.inTitle && <span className="pmb-ins__tag">Not in title</span>}
                  </th>
                  <td>{num(q.volume)}</td>
                  <td>{q.clickShare}%</td>
                  <td>{q.purchaseShare}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pm-caption">Your share of all clicks and purchases for each search term on Amazon.in (Search Query Performance).</p>
      </Section>

      <Section title="Customer voice" source={`${num(d.reviews)} ratings`}>
        <p className="pmb-ins__rating">
          <Star aria-hidden="true" />
          <strong>{d.rating.toFixed(1)}</strong>
          <span className="pm-caption">out of 5</span>
        </p>
        <ul className="pmb-ins__themes">
          {d.themes.map((t) => (
            <li key={t.text}>
              {t.good ? <ThumbsUp aria-hidden="true" /> : <ThumbsDown aria-hidden="true" />}
              <span>
                <span className="pmb-ins__theme">
                  {t.text} <span className="pm-caption">· {t.mentions} reviews</span>
                </span>
                {t.fix && <span className="pmb-ins__fix">{t.fix}</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="pm-caption">Themes ListAI found in the {num(Math.round(d.reviews * 0.22))} reviews with text. A theme needs at least 1 in 20 of them.</p>
      </Section>

      <Section title="Forecast & market" source="ListAI estimate">
        <div className="pmb-ins__fc">
          <p className="pmb-ins__fct">Stock</p>
          {d.stockOut ? (
            <p className={cx("pmb-ins__text", d.stockOut[1] < 21 && "pmb-offer__low")}>
              Runs out in {d.stockOut[0]}–{d.stockOut[1]} days at the current pace
            </p>
          ) : (
            <p className="pmb-ins__text">Not selling: no stock-out expected</p>
          )}
          <p className="pm-caption">From the last 30 days&apos; sales; the range allows for day-to-day swings.</p>
        </div>
        <div className="pmb-ins__fc">
          <p className="pmb-ins__fct">Season</p>
          <p className="pmb-ins__text">
            Searches for “{d.season.query}” in Dec–Jan: {d.season.rise[0] >= 0 ? "+" : "−"}
            {Math.abs(d.season.rise[0])} to {d.season.rise[1] >= 0 ? "+" : "−"}
            {Math.abs(d.season.rise[1])}% against Nov
          </p>
          <SeasonBars months={d.season.months} nowIdx={d.season.nowIdx} label={`Searches by month from December 2025 to November 2026, 100 is the yearly average: ${Array.from({ length: 12 }, (_, k) => (d.season.nowIdx + 1 + k) % 12).map((i) => `${MONTHS[i]} ${d.season.months[i]}`).join(", ")}`} />
          <p className="pm-caption">Amazon.in searches by month, Dec 2025 to Nov 2026 (100 = the year&apos;s average). The forecast follows last year&apos;s Dec–Jan (darker), adjusted for this year&apos;s level.</p>
        </div>
        <div className="pmb-ins__fc">
          <p className="pmb-ins__fct">Price</p>
          <p className="pmb-ins__text">
            {inr(d.price)} is {d.market.position === "within" ? "within" : d.market.position} the usual range for similar listings ({inr(d.market.low)}–{inr(d.market.high)})
          </p>
          <PriceRange price={d.price} low={d.market.low} high={d.market.high} />
          <p className="pm-caption">Middle half of public prices for similar {d.sub.toLowerCase()} on Amazon.in this week. Their sales aren&apos;t public, so we don&apos;t show them.</p>
        </div>
      </Section>
    </div>
  );
}

/* ── Catalogue Insights ── */

/* ── Catalogue data: shared by the panel and the strip on Amazon Listing, so both always say the same ── */

function catalogueRows(flow: Flow) {
  const imported = flow.products.filter((p) => flow.state.items[p.id]).map((p) => p.id);
  const ids = imported.filter((id) => onAmazon(flow, id));
  const rows = ids.map((id) => ({ id, name: flow.product(id).name, score: scoreOf(flow.startAssets(id)), live: flow.liveScore(id), d: dataFor(flow, id), it: flow.state.items[id] }));
  return { rows, drafts: imported.length - ids.length };
}
type CatRow = ReturnType<typeof catalogueRows>["rows"][number];

const totalOf = (rows: CatRow[], w: "now" | "prev"): Period => {
  const sum = (k: keyof Period) => rows.reduce((t, r) => t + r.d[w][k], 0);
  const sessions = sum("sessions");
  const units = sum("units");
  return { sessions, units, revenue: sum("revenue"), conversion: sessions ? (units / sessions) * 100 : 0 };
};
/** Under 21 days of stock at the current pace (the top of the estimate range). */
const runningLow = (rows: CatRow[]) => rows.filter((r) => r.d.stockOut && r.d.stockOut[1] < 21).sort((a, b) => a.d.stockOut![0] - b.d.stockOut![0]);
/** Categories expecting more searches in Dec–Jan, biggest rise first. */
const seasonSubs = (rows: CatRow[]) =>
  [...new Set(rows.map((r) => itemFor(r.name).sub))]
    .map((sub) => {
      const xs = rows.filter((r) => itemFor(r.name).sub === sub);
      const c = itemFor(xs[0].name);
      return { sub, n: xs.length, avg: Math.round(xs.reduce((t, r) => t + r.live, 0) / xs.length), rise: seasonAhead(sub, c.kind, c.audience), audience: c.audience };
    })
    .filter((s) => s.rise[0] + s.rise[1] > 0)
    .sort((a, b) => b.rise[0] - a.rise[0])
    .slice(0, 4);

function CatalogueView({ onOpen, focus }: { onOpen: (id: string) => void; focus?: "attention" }) {
  const flow = useFlow();
  const { rows, drafts } = catalogueRows(flow);
  const total = (w: "now" | "prev") => totalOf(rows, w);
  const attentionRef = useRef<HTMLDivElement>(null);
  // Opened from "N running low" on the strip: start at Needs attention
  useEffect(() => {
    if (focus === "attention") attentionRef.current?.scrollIntoView({ block: "start" });
  }, [focus]);

  const bands = [
    { name: "Low · 0–30", f: (s: number) => s <= 30 },
    { name: "Medium · 31–70", f: (s: number) => s > 30 && s <= 70 },
    { name: "High · 71–97", f: (s: number) => s > 70 },
  ].map((b) => {
    const xs = rows.filter((r) => b.f(r.score));
    const s = xs.reduce((t, r) => t + r.d.now.sessions, 0);
    const u = xs.reduce((t, r) => t + r.d.now.units, 0);
    return { name: b.name, n: xs.length, conv: s ? (u / s) * 100 : 0 };
  });
  const maxConv = Math.max(...bands.map((b) => b.conv), 1);

  const medianSessions = [...rows].sort((a, b) => a.d.now.sessions - b.d.now.sessions)[Math.floor(rows.length / 2)]?.d.now.sessions ?? 0;
  const running = runningLow(rows);
  const traffic = rows.filter((r) => r.d.now.sessions >= medianSessions && r.live <= 50).sort((a, b) => b.d.now.sessions - a.d.now.sessions);
  const falling = rows.filter((r) => change(r.d.now.conversion, r.d.prev.conversion) < -15);

  const subs = seasonSubs(rows);

  const published = rows.filter((r) => r.it.live.length > 0).length;

  const attention: { title: string; why: string; list: typeof rows; detail: (r: (typeof rows)[number]) => string }[] = [
    { title: "Running out of stock", why: "Under 21 days left at the current pace", list: running, detail: (r) => `${r.d.stockOut![0]}–${r.d.stockOut![1]} days · ${r.d.stock} left` },
    { title: "Best to improve next", why: "Above-median traffic, score 50 or less", list: traffic, detail: (r) => `${num(r.d.now.sessions)} sessions · score ${r.live}` },
    { title: "Unit session % down", why: "More than 15% below the previous 30 days", list: falling, detail: (r) => `${r.d.now.conversion.toFixed(1)}% (was ${r.d.prev.conversion.toFixed(1)}%)` },
  ];

  if (!rows.length) return <p className="pmb-ins__text">No listings on Amazon yet. Insights start once a listing is live.</p>;

  return (
    <div className="pmb-ins">
      <Section title="Last 30 days" source="Seller Central · Business reports">
        <Stats now={total("now")} prev={total("prev")} />
        <p className="pm-caption">
          {rows.length} listings live on Amazon{drafts > 0 ? `; ${drafts} draft${drafts > 1 ? "s" : ""} not counted` : ""}.
        </p>
      </Section>

      <Section title="Score and unit session %" source={WINDOW}>
        <ul className="pmb-ins__bands">
          {bands.map((b) => (
            <li key={b.name}>
              <span className="pmb-ins__bandname">
                {b.name} <span className="pm-caption">· {b.n}</span>
              </span>
              <span className="pmb-ins__bandbar" aria-hidden="true">
                <span style={{ width: `${(b.conv / maxConv) * 100}%` }} />
              </span>
              <span className="pmb-ins__bandval">{b.n ? `${b.conv.toFixed(1)}%` : "—"}</span>
            </li>
          ))}
        </ul>
        <p className="pm-caption">Unit session % of your listings by the score they had during these 30 days. It shows a link, not proof that the score caused it.</p>
      </Section>

      <div ref={attentionRef} className="pmb-ins__anchor">
      <Section title="Needs attention">
        {attention.map((g) => (
          <div key={g.title} className="pmb-ins__group">
            <p className="pmb-ins__fct">
              {g.title} <span className="pm-caption">· {g.list.length}</span>
            </p>
            <p className="pm-caption">{g.why}</p>
            {g.list.length ? (
              <ul className="pmb-ins__list">
                {g.list.slice(0, 3).map((r) => (
                  <li key={r.id}>
                    <button type="button" className="pmb-ins__row" onClick={() => onOpen(r.id)}>
                      <span className="pmb-ins__rowname">{r.name}</span>
                      <span className="pm-caption">{g.detail(r)}</span>
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pmb-ins__text pmb-ins__none">None right now</p>
            )}
          </div>
        ))}
      </Section>
      </div>

      <Section title="Season ahead" source="ListAI estimate · Dec–Jan">
        {subs.length ? (
          <ul className="pmb-ins__list">
            {subs.map((s) => (
              <li key={s.sub} className="pmb-ins__seasonrow">
                <span className="pmb-ins__rowname">
                  {s.audience} › {s.sub}
                </span>
                <span className="pm-caption">
                  {s.n} listing{s.n > 1 ? "s" : ""} · average score {s.avg}
                </span>
                <span className="pmb-ins__rise">
                  {s.rise[0] >= 0 ? "+" : "−"}{Math.abs(s.rise[0])} to +{s.rise[1]}%
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pmb-ins__text">No category of yours expects more searches in Dec–Jan.</p>
        )}
        <p className="pm-caption">Change in Amazon.in searches against Nov, from the last 12 months by month. Improve these before the rise.</p>
      </Section>

      <Section title="After ListAI's changes">
        <p className="pmb-ins__text">
          {published
            ? `${published} listing${published > 1 ? "s" : ""} with ListAI changes on Amazon since Nov 30. First comparisons on Dec 14, after 14 days of sales.`
            : "No ListAI changes on Amazon yet. Once you publish, each listing is compared over the 14 days before and after, next to listings you didn't change."}
        </p>
      </Section>
    </div>
  );
}

/* ── Report preview ── */

function ReportPreview({ id, onClose }: { id: string | null; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const name = id ? flow.product(id).name : "All listings";
  const ids = id ? [id] : flow.products.map((p) => p.id).filter((x) => onAmazon(flow, x));
  const ds = ids.map((x) => dataFor(flow, x));
  const units = ds.reduce((t, d) => t + d.now.units, 0);
  const revenue = ds.reduce((t, d) => t + d.now.revenue, 0);
  const sessions = ds.reduce((t, d) => t + d.now.sessions, 0);
  const one = id ? ds[0] : null;
  const captionStart = `${WINDOW} · generated Nov 30, 2026 · `;
  const caption = captionStart + (id ? flow.idLabel(id) : `${ids.length} live listings`);
  const usp = `${sessions ? ((units / sessions) * 100).toFixed(1) : "0.0"}%`;
  const toc = id
    ? ["Last 30 days and Best Sellers Rank", "After ListAI's changes", "Price, stock and fees", "Search terms: clicks and sales share", "Customer voice and suggested fixes", "Forecast: stock, season, price"]
    : ["Catalogue: last 30 days", "Score and unit session %", "Needs attention", "Season ahead", "After ListAI's changes", "Appendix: every listing"];
  const highlights = one
    ? `Highlights: ${one.stockOut ? `stock lasts ${one.stockOut[0]}–${one.stockOut[1]} days; ` : ""}rated ${one.rating.toFixed(1)} from ${num(one.reviews)}; searches for “${one.season.query}” ${one.season.rise[0] >= 0 ? "rise" : "fall"} in Dec–Jan.`
    : null;
  const sources = "Sources: Seller Central business reports, Brand Analytics, public Amazon.in prices. Estimates are marked and shown as ranges.";
  // Download saves a real sample PDF of this page, marked as a sample, and says so in a success message
  const download = () => {
    const blob = buildReportPdf({
      overline: "Maayka · Amazon.in · Insights",
      title: name,
      caption,
      metrics: [
        { label: "Revenue", value: inr(revenue) },
        { label: "Units", value: num(units) },
        { label: "Sessions", value: num(sessions) },
        { label: "Unit session %", value: usp },
      ],
      contents: toc,
      highlights: highlights ? highlights.replace(/^Highlights: /, "") : undefined,
      sources,
    });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    saveFile(blob, `Maayka-${id ? slug : "catalogue"}-report-sample.pdf`);
    notify({ tone: "success", message: "Report downloaded. This is a sample report made for the prototype." });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Report preview"
      description={`${id ? "Listing" : "Catalogue"} report · data up to ${DATA_UP_TO}`}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" icon={<Download />} onClick={download}>
            Download PDF
          </Button>
        </>
      }
    >
      <article className="pmb-report" aria-label="Report page">
        <header className="pmb-report__head">
          <p className="pm-overline">Maayka · Amazon.in · Insights</p>
          <h3 className="pm-title-md">{name}</h3>
          <p className="pm-caption">
            {captionStart}
            {id ? flow.idNode(id) : `${ids.length} live listings`}
          </p>
        </header>
        <div className="pmb-report__grid">
          <div>
            <span className="pm-caption">Revenue</span>
            <strong>{inr(revenue)}</strong>
          </div>
          <div>
            <span className="pm-caption">Units</span>
            <strong>{num(units)}</strong>
          </div>
          <div>
            <span className="pm-caption">Sessions</span>
            <strong>{num(sessions)}</strong>
          </div>
          <div>
            <span className="pm-caption">Unit session %</span>
            <strong>{usp}</strong>
          </div>
        </div>
        <ol className="pmb-report__toc">
          {toc.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        {highlights && <p className="pm-caption">{highlights}</p>}
        <p className="pm-caption pmb-report__foot">{sources}</p>
      </article>
    </Modal>
  );
}

/* ── The panel ── */

/** The Insights side panel. Opens on one listing or the catalogue; the catalogue's lists open a listing in place. */
/* ── Listings only: the seller chose not to share sales and stock reports at connect (2026-12-06) ──
   Insights don't disappear: they fall back to what needs no sales data, and say once why the rest is missing and
   what sharing would add. Sharing is the same short Amazon re-approval as search terms. */

const SALES_WHY = "Sales and stock reports aren't shared, so what to fix next is ranked by score alone.";
const SALES_PROMISE = "Used for Insights only. Never shared, never compared with other sellers.";

function ShareSales({ link, onShared }: { link?: boolean; onShared?: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const share = () => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => {
      stripShown = true; // they just asked for the numbers: no blur on the way back
      flow.setSalesData(true);
      notify({ tone: "success", message: "Sales reports shared. Insights now show sales, stock and results." });
      onShared?.();
    }, 1100);
  };
  const label = busy ? "Sharing sales reports" : "Share sales reports";
  return link ? (
    <button type="button" className="pmb-link pmb-instrip__cta" onClick={share} aria-busy={busy || undefined} title="Re-authorizes Dresma on Amazon to read your sales and stock reports">
      {busy && <Spinner size={13} />} {label}
    </button>
  ) : (
    <Button size="sm" icon={busy ? <Spinner size={13} /> : undefined} aria-busy={busy || undefined} onClick={share} title="Re-authorizes Dresma on Amazon to read your sales and stock reports">
      {label}
    </Button>
  );
}

export function InsightsPanel({ id, focus, onClose }: { id?: string; focus?: "attention"; onClose: () => void }) {
  const flow = useFlow();
  // From the catalogue, a listing opens in the same panel with a way back
  const [view, setView] = useState<string | null>(id ?? null);
  const [report, setReport] = useState(false);
  const fromCatalogue = !id;
  const backRef = useRef<HTMLButtonElement>(null);
  // Opening a listing from the catalogue moves focus to "All listings", so keyboard users start at the top of it
  useEffect(() => {
    if (fromCatalogue && view) backRef.current?.focus();
  }, [fromCatalogue, view]);
  const draft = view ? !onAmazon(flow, view) : false;

  if (!flow.state.salesData)
    return (
      <Drawer open onClose={onClose} title={view ? "Insights" : "Catalogue insights"} description={view ? flow.product(view).name : "All listings on Amazon.in"}>
        <div className="pmb-ins pmb-ins--off">
          <p className="pmb-ins__text">{SALES_WHY}</p>
          <p className="pm-caption">Share them to see sessions, unit session % and revenue for each listing, stock running low, and whether ListAI&apos;s changes moved sales. {SALES_PROMISE}</p>
          <div>
            <ShareSales />
          </div>
        </div>
      </Drawer>
    );

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        title={view ? "Insights" : "Catalogue insights"}
        description={view ? flow.product(view).name : `All listings on Amazon.in · ${WINDOW}`}
        actions={
          !draft && (
            <Button size="sm" icon={<Download />} onClick={() => setReport(true)}>
              Report
            </Button>
          )
        }
        footer={
          <p className="pm-caption pmb-ins__access">
            <Lock aria-hidden="true" /> Visible to admins and managers · Manage access in Settings
          </p>
        }
      >
        {fromCatalogue && view && (
          <button type="button" className="pmb-link pmb-ins__back" ref={backRef} onClick={() => setView(null)}>
            <ArrowLeft aria-hidden="true" /> All listings
          </button>
        )}
        {view ? (
          draft ? (
            <p className="pmb-ins__text">This is a draft, not on Amazon yet. Sales, search and reviews show here once it&apos;s live.</p>
          ) : (
            <ListingView key={view} id={view} />
          )
        ) : (
          <CatalogueView onOpen={setView} focus={focus} />
        )}
        {!fromCatalogue && view && (
          <p className="pm-caption pmb-ins__more">
            The whole catalogue&apos;s insights are at the top of Amazon Listing <ArrowRight aria-hidden="true" />
          </p>
        )}
      </Drawer>
      {report && <ReportPreview id={view} onClose={() => setReport(false)} />}
    </>
  );
}

/* ── The strip on Amazon Listing: the catalogue's headline numbers and the way in ──
   It sits above Listing health, which is about the score and fades once listings reach the benchmark; Insights
   stays. Blue = learn/information in this prototype, the same tint as the connect page's guidance panel.
   Every number is the panel's own (same rows, same totals), so the strip never says what the panel doesn't. */

/** Revealed once per visit: coming back from a listing doesn't blur it again. */
let stripShown = false;

export function InsightsStrip() {
  const flow = useFlow();
  const [open, setOpen] = useState<null | "all" | "attention">(null);
  // Blurred on arrival: right after an import the score is the story, and revenue shouldn't sit open on a shared
  // screen. One click shows it, in place.
  const [shown, setShownState] = useState(stripShown);
  const sideRef = useRef<HTMLDivElement>(null);
  const reveal = () => {
    stripShown = true;
    setShownState(true);
    // The link goes away, so focus moves to what replaced it
    setTimeout(() => sideRef.current?.querySelector<HTMLElement>(".pmb-instrip__cta")?.focus(), 0);
  };
  const { rows } = catalogueRows(flow);
  const now = totalOf(rows, "now");
  const prev = totalOf(rows, "prev");
  const low = runningLow(rows).length;
  const season = seasonSubs(rows)[0];
  const sales = flow.state.salesData;
  const hidden = sales && rows.length > 0 && !shown;

  return (
    <section className={cx("pmb-instrip", hidden && "is-hidden")} aria-labelledby="instrip-t">
      <span className="pmb-instrip__icon" aria-hidden="true">
        <BarChart3 />
      </span>
      <div className="pmb-instrip__body">
        <h2 id="instrip-t" className="pm-title-sm">
          Insights
        </h2>
        {rows.length && !sales ? (
          // Listings only: no revenue or stock to show (or blur), so the strip says why and keeps the season, which
          // comes from Amazon search trends, not the seller's sales
          <ul className="pmb-instrip__facts">
            <li className="pmb-instrip__lead">{SALES_WHY}</li>
            {season && (
              <li>
                {season.sub} searches up {season.rise[0] > 0 ? `${season.rise[0]}–${season.rise[1]}%` : `to ${season.rise[1]}%`} in <span className="pm-nowrap">Dec–Jan</span>
              </li>
            )}
          </ul>
        ) : rows.length ? (
          // While hidden the numbers are blurred and out of reach (not read out, not focusable)
          <ul className="pmb-instrip__facts" aria-hidden={hidden || undefined} inert={hidden}>
            <li className="pmb-instrip__lead">
              Last 30 days: <strong>{inr(now.revenue)}</strong> revenue{" "}
              {/* The change is spelled out, so "+12%" never floats without saying against what */}
              {Math.abs(change(now.revenue, prev.revenue)) < 1 ? (
                <span className="pmb-instrip__vs">(about the same as the 30 days before)</span>
              ) : (
                <span className="pmb-instrip__vs">
                  <Delta now={now.revenue} prev={prev.revenue} label="" /> vs the 30 days before
                </span>
              )}
            </li>
            {low > 0 && (
              <li>
                <button type="button" className="pmb-instrip__link" onClick={() => setOpen("attention")} aria-haspopup="dialog">
                  {low} listing{low > 1 ? "s" : ""} running low on stock
                </button>
              </li>
            )}
            {season && (
              <li>
                {season.sub} searches up {season.rise[0] > 0 ? `${season.rise[0]}–${season.rise[1]}%` : `to ${season.rise[1]}%`} in <span className="pm-nowrap">Dec–Jan</span>
              </li>
            )}
          </ul>
        ) : (
          <p className="pmb-instrip__facts">Insights start once a listing is live on Amazon.</p>
        )}
        {hidden && <p className="pm-sr-only">Sales, stock and season numbers are hidden. Use View insights to show them.</p>}
      </div>
      {rows.length > 0 && !sales && (
        <div className="pmb-instrip__side">
          <p className="pm-caption pmb-instrip__access">{SALES_PROMISE}</p>
          <ShareSales link onShared={reveal} />
        </div>
      )}
      {rows.length > 0 && sales && (
        <div className="pmb-instrip__side" ref={sideRef}>
          <p className="pm-caption pmb-instrip__access">
            <Lock aria-hidden="true" /> <span className="pmb-instrip__accesslong">Visible to admins and managers</span>
            <span className="pmb-instrip__accessshort">Admins and managers only</span>
          </p>
          {hidden ? (
            <button type="button" className="pmb-link pmb-instrip__reveal" onClick={reveal}>
              <Eye aria-hidden="true" /> View insights
            </button>
          ) : (
            <button type="button" className="pmb-link pmb-instrip__cta" onClick={() => setOpen("all")} aria-haspopup="dialog">
              Open Insights <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {open && <InsightsPanel focus={open === "attention" ? "attention" : undefined} onClose={() => setOpen(null)} />}
    </section>
  );
}
