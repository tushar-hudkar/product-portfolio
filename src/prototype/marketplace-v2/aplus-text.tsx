"use client";

/**
 * Edit A+ content's words (2026-12-01): the same idea as an infographic's "Edit text". The words are typed (exact,
 * checked like bullet points) and ListAI re-lays the modules with them; the design stays. Basic A+ here is a banner
 * headline and three modules, each with a title and a short text.
 */
import { useState } from "react";
import { Button, cx } from "../marketplace/components/ui";
import { Drawer } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { itemFor } from "./catalog";
import { aplusImages } from "./parts";
import { useFlow } from "./store";
import { check, Msg } from "./infographic-text";

export type APlusText = { headline: string; modules: { t: string; d: string }[] };

const HEAD_MAX = 60;
const TITLE_MAX = 30;
const TEXT_MAX = 120;

/** What the A+ says now (the banner headline and the three modules under it). */
export function aplusTextFor(name: string): APlusText {
  const c = itemFor(name);
  return { headline: `${c.short}, made for ${c.occasion.toLowerCase()}`, modules: aplusImages(name).slice(1).map((m) => ({ t: m.t, d: m.d })) };
}

/** Saved words per listing, kept while the prototype stays open. */
const saved: Record<string, APlusText> = {};
export const savedAplusText = (id: string) => saved[id];
export const clearAplusText = (id: string) => void delete saved[id];

export function APlusTextEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const p = flow.product(id);
  const start = savedAplusText(id) ?? aplusTextFor(p.name);
  const [headline, setHeadline] = useState(start.headline);
  const [modules, setModules] = useState(start.modules);
  const head = check(headline, HEAD_MAX);
  const rows = modules.map((m) => ({ t: check(m.t, TITLE_MAX), d: check(m.d, TEXT_MAX) }));
  // Every module keeps a title: Amazon's module needs one, and an empty one would leave a gap in the layout
  const blocked = !headline.trim() || !!head.banned || head.long || modules.some((m) => !m.t.trim()) || rows.some((r) => r.t.banned || r.t.long || r.d.banned || r.d.long);
  const same = JSON.stringify({ headline, modules }) === JSON.stringify(start);
  const set = (i: number, k: "t" | "d", v: string) => setModules((ms) => ms.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const save = () => {
    saved[id] = { headline: headline.trim(), modules: modules.map((m) => ({ t: m.t.trim(), d: m.d.trim() })) };
    flow.editAsset(id, "aplus", "Text edited by you");
    onClose();
    notify({ message: "A+ content updated with your exact words. Free; it waits for your review and goes live with your next publish." });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={520}
      title="Edit A+ text"
      description="Type the exact words. ListAI lays them into the same modules and design."
      footer={
        <div className="pmb-ifx__foot">
          <span className="pm-caption">Free · waits for your review</span>
          <span className="pmb-ifx__acts">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={blocked || same} onClick={save}>
              Save
            </Button>
          </span>
        </div>
      }
    >
      <form
        className="pmb-ifx"
        onSubmit={(e) => {
          e.preventDefault();
          if (!blocked && !same) save();
        }}
      >
        <div className="pmb-ifx__field">
          <div className="pmb-ifx__label">
            <label htmlFor="apx-head" className="pm-title-sm">
              Banner headline
            </label>
            <span className="pm-caption">
              {headline.length}/{HEAD_MAX}
            </span>
          </div>
          <input
            id="apx-head"
            className={cx("pm-input", (head.banned || head.long || !headline.trim()) && "is-invalid")}
            value={headline}
            aria-invalid={!!head.banned || head.long}
            aria-describedby="apx-head-msg"
            onChange={(e) => setHeadline(e.target.value)}
          />
          <Msg forId="apx-head-msg" r={head} max={HEAD_MAX} text={headline} where="A+ content" />
        </div>

        <fieldset className="pmb-ifx__callouts">
          <legend className="pm-title-sm">Modules</legend>
          <p className="pm-caption">Basic A+ has three modules under the banner. Each needs a title; the text is a sentence or two.</p>
          <ol>
            {modules.map((m, i) => (
              <li key={i} className="pmb-ifx__callout is-module">
                <span className="pmb-ifx__n" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="pmb-ifx__pair">
                  <label className="pm-sr-only" htmlFor={`apx-t-${i}`}>
                    Module {i + 1} title
                  </label>
                  <input
                    id={`apx-t-${i}`}
                    className={cx("pm-input pmb-ifx__title", (rows[i].t.banned || rows[i].t.long || !m.t.trim()) && "is-invalid")}
                    value={m.t}
                    placeholder="Module title"
                    aria-invalid={!!rows[i].t.banned || rows[i].t.long || !m.t.trim()}
                    aria-describedby={`apx-t-${i}-msg`}
                    onChange={(e) => set(i, "t", e.target.value)}
                  />
                  <Msg forId={`apx-t-${i}-msg`} r={rows[i].t} max={TITLE_MAX} text={m.t} where="A+ content" />
                  {!m.t.trim() && (
                    <p id={`apx-t-${i}-msg`} className="pmb-copyedit__err pm-caption">
                      Each module needs a title.
                    </p>
                  )}
                  <label className="pm-sr-only" htmlFor={`apx-d-${i}`}>
                    Module {i + 1} text
                  </label>
                  <textarea
                    id={`apx-d-${i}`}
                    rows={2}
                    className={cx("pm-input pmb-copyedit__ta", (rows[i].d.banned || rows[i].d.long) && "is-invalid")}
                    value={m.d}
                    placeholder="A sentence or two"
                    aria-invalid={!!rows[i].d.banned || rows[i].d.long}
                    aria-describedby={`apx-d-${i}-msg`}
                    onChange={(e) => set(i, "d", e.target.value)}
                  />
                  <Msg forId={`apx-d-${i}-msg`} r={rows[i].d} max={TEXT_MAX} text={m.d} where="A+ content" />
                </div>
              </li>
            ))}
          </ol>
        </fieldset>
      </form>
    </Drawer>
  );
}
