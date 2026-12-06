"use client";

import { useState } from "react";
import { CopyPlus, Pencil, RefreshCw, Replace, Trash2, Type } from "../core/components/icons";
import { useToast } from "../core/components/toast";
import { scoreOf, type Assets, type FixId, type Img } from "./data";
import { useFlow } from "./store";
import { EditPanel, ItemMenu, type MenuItem } from "./item-menu";
import { revisionItem } from "./revisions";
import { clearInfographicText, InfographicTextEditor } from "./infographic-text";
import { APlusTextEditor, clearAplusText } from "./aplus-text";

const kindFix: Record<Img["kind"], FixId> = { main: "angle", angle: "angle", lifestyle: "lifestyle", infographic: "infographic", video: "video" };
const kindName: Record<Img["kind"], string> = { main: "Main image", angle: "Angle", lifestyle: "Lifestyle image", infographic: "Infographic", video: "Product video" };

/** Who made an asset decides what can be done with it. */
export type Origin = "amazon" | "photo" | "ai" | "pro";
export function originOf(img: Img, expert: FixId[]): Origin {
  const f = kindFix[img.kind];
  if (!img.generated) return "amazon";
  if (expert.includes(f)) return "pro";
  return f === "angle" ? "photo" : "ai";
}
const originText: Record<Origin, string> = {
  amazon: "From your Amazon listing",
  photo: "Your photo · checked and retouched by ListAI",
  ai: "Made by ListAI",
  pro: "Made by our team with Pro touch",
};

/** Points a listing loses if one asset of this kind goes. */
function lossOf(a: Assets, f: FixId) {
  const n: Assets = { ...a, loss: { ...a.loss } };
  if (f === "angle") n.angles = Math.max(0, a.angles - 1);
  if (f === "lifestyle") n.lifestyle = Math.max(0, a.lifestyle - 1);
  if (f === "infographic") n.infographic = 0;
  if (f === "video") n.video = 0;
  if (f === "aplus") n.aplus = "none";
  n.retouch = Math.min(n.retouch, n.angles + n.lifestyle);
  return scoreOf(a) - scoreOf(n);
}

/**
 * Actions for the asset in view, following who made it:
 * - AI-made: Edit (describe a change), Regenerate, Delete. Free.
 * - Your photo or from Amazon: Edit (crop, straighten, brighten, clean background), Replace for angles, Delete.
 * - Pro touch: Request a change from our team, Delete. AI never edits expert work.
 * The main image can be edited or replaced but not deleted: Amazon requires one.
 * Every change waits for review and goes live with the next publish; delete can be undone.
 */
export function AssetActions({ id, img, frozen, onShow }: { id: string; img: Img; frozen: boolean; onShow?: (key: string) => void }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const f = kindFix[img.kind];
  const origin = originOf(img, it.expert);
  const edit = it.edits?.[img.key];
  const name = kindName[img.kind];

  const [textOpen, setTextOpen] = useState(false);
  // Suggestions fit the kind of image: a scene (lifestyle) changes light and setting; an infographic changes its
  // design (its words are edited exactly, in "Edit text"); a photo gets light touch-ups only.
  const remade = img.kind === "infographic" ? it.remade?.infographic : undefined;
  const isNew = img.key === "info-new";
  const chips =
    img.kind === "infographic"
      ? origin === "ai"
        ? ["Use brand colours", "Bigger product", "Different layout", "Fewer callouts"]
        : // The seller's own infographic is a flat picture: light changes that never touch its words
          ["Use brand colours", "Bigger product"]
      : origin === "ai"
        ? ["Warmer light", "Different setting", "Closer crop", "Use brand colours"]
        : ["Crop tighter", "Straighten", "Brighten", "Clean background"];

  const applyEdit = (text: string) => {
    flow.editAsset(id, img.key, text);
    notify({ tone: "success", message: `${name} edited with ListAI: “${text}”. Free; it waits for your review.` });
  };
  const remove = () => {
    // A recreated infographic and its original: deleting one keeps the other, so the score doesn't change
    if (remade && isNew && remade.original) {
      flow.setRemade(id, "infographic", undefined);
      onShow?.("info");
      return notify({ message: "New infographic deleted. Your original stays.", action: { label: "Undo", onClick: () => (flow.setRemade(id, "infographic", remade), onShow?.("info-new")) } });
    }
    if (remade && !isNew) {
      flow.setRemade(id, "infographic", { ...remade, original: false });
      onShow?.("info-new");
      return notify({
        message: "Original infographic deleted. Your new one stays, so the score doesn't change. It's removed from Amazon with your next publish.",
        action: { label: "Undo", onClick: () => (flow.setRemade(id, "infographic", remade), onShow?.("info")) },
      });
    }
    if (remade && isNew) {
      // The original was already deleted: this was the only infographic left
      const pts = lossOf(a, f);
      flow.setRemade(id, "infographic", undefined);
      flow.removeAsset(id, f);
      return notify({
        message: `Infographic deleted${pts > 0 ? ` · −${pts} pts` : ""}. It's removed from Amazon with your next publish.`,
        action: { label: "Undo", onClick: () => (flow.restoreAsset(id, f), flow.setRemade(id, "infographic", remade), onShow?.("info-new")) },
      });
    }
    const pts = lossOf(a, f);
    flow.removeAsset(id, f);
    // Only something already on Amazon needs removing there; a new asset simply won't be published.
    const onAmazon = !img.generated || it.live.includes(f);
    notify({
      message: `${name} deleted${pts > 0 ? ` · −${pts} pts` : ""}. ${onAmazon ? "It's removed from Amazon with your next publish." : "It won't be published."}`,
      action: { label: "Undo", onClick: () => flow.restoreAsset(id, f) },
    });
  };

  const items: MenuItem[] = [];
  // A ListAI infographic's words are typed, not prompted: image models misspell text, and the words must be exact
  if (origin === "ai" && img.kind === "infographic") items.push({ label: "Edit text", icon: <Type aria-hidden="true" />, meta: "Free", onSelect: () => setTextOpen(true) });
  if (origin === "pro") items.push(revisionItem(flow, notify, id, f, name));
  else if (img.kind !== "video")
    items.push({
      label: origin === "ai" ? "Edit with ListAI" : "Edit",
      icon: <Pencil aria-hidden="true" />,
      meta: "Free",
      panel: (close) => (
        <EditPanel
          hint={
            origin === "ai" && img.kind === "infographic"
              ? "Change the design, or pick one. To change the words, use Edit text. Free."
              : origin === "ai"
                ? "Describe a change, or pick one. Free."
                : img.kind === "infographic"
                  ? "Light changes that keep your words exactly as they are. To change the words, recreate it as editable. Free."
                  : "Light edits that keep the product exactly as it is. Free."
          }
          chips={chips}
          placeholder={
            origin === "ai" && img.kind === "infographic"
              ? "e.g. put the size chart on the right"
              : origin === "ai"
                ? "e.g. a café table instead of a sofa"
                : img.kind === "infographic"
                  ? "e.g. a lighter background"
                  : "e.g. remove the crease on the sleeve"
          }
          onApply={(t) => {
            close();
            applyEdit(t);
          }}
        />
      ),
    });
  // The seller's own infographic: ListAI reads its words and rebuilds it as an editable version, next to the original
  if (origin === "amazon" && img.kind === "infographic" && !remade)
    items.push({
      label: "Recreate as editable",
      icon: <CopyPlus aria-hidden="true" />,
      meta: "Free",
      onSelect: () => {
        // A fresh recreation starts from the original's words, not from a version deleted earlier
        clearInfographicText(id, "info-new");
        flow.remake(id, "infographic");
        onShow?.("info-new");
        notify({ tone: "success", message: "Recreated as an editable infographic, with your words. Your original stays next to it: compare, then delete the one you don't want. Free; it waits for your review." });
      },
    });
  if (origin === "ai")
    items.push({
      label: "Regenerate",
      icon: <RefreshCw aria-hidden="true" />,
      meta: "Free",
      onSelect: () => {
        flow.regenAsset(id, f);
        notify({ tone: "success", message: img.kind === "infographic" && img.copy ? "New infographic design made, with the same words. Free; it waits for your review." : `New ${name.toLowerCase()} made. Free; it waits for your review.` });
      },
    });
  if (f === "angle") items.push({ label: "Replace with your photo", icon: <Replace aria-hidden="true" />, onSelect: () => document.getElementById(`replace-${img.key}`)?.click() });
  if (img.kind !== "main") items.push({ label: "Delete", icon: <Trash2 aria-hidden="true" />, onSelect: remove });

  return (
    <>
      {/* While our team revises it, this item only shows the revision (no edit or delete); the rest of the listing stays editable */}
      <ItemMenu infoInMenu className="pmb-stagetools pmb-reveal" label={name} info={`${name} · ${isNew ? "Recreated by ListAI from your Amazon infographic" : originText[origin]}${edit ? ` · edited: ${edit.toLowerCase()}` : ""}`} items={frozen ? [] : flow.revisionOf(id, f).open ? [revisionItem(flow, notify, id, f, name)] : items} />
      {textOpen && <InfographicTextEditor id={id} imgKey={img.key} onClose={() => setTextOpen(false)} />}
      {f === "angle" && (
        <input
          id={`replace-${img.key}`}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            if (!e.target.files?.length) return;
            flow.editAsset(id, img.key, "Replaced with your photo");
            notify({ tone: "success", message: `${name} replaced. ListAI checked it against Amazon's image rules and retouched it for free.` });
          }}
        />
      )}
    </>
  );
}

/**
 * A+ actions, by who made it (2026-12-01):
 * - ListAI A+ (or a recreated one): Edit text, Regenerate, Delete. Free.
 * - Imported from Amazon (Basic): Recreate as editable (a new version next to the original), Delete.
 * - Imported Premium: can't be recreated (ListAI makes Basic only); the menu says why. Delete.
 * - Pro touch: Request a change, Delete.
 * Amazon shows one A+ per listing, so with a recreated version the seller compares New and Original and deletes
 * the one they don't want; if they keep both, the new one is what publishes.
 */
export function APlusActions({ id, frozen, view, onView }: { id: string; frozen: boolean; view?: "new" | "original"; onView?: (v: "new" | "original") => void }) {
  const flow = useFlow();
  const notify = useToast();
  const [textOpen, setTextOpen] = useState(false);
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const remade = it.remade?.aplus;
  const showingNew = !!remade && (view !== "original" || !remade.original);
  const showingOriginal = !!remade && remade.original && view === "original";
  const madeByAi = a.aplus === "basic" && it.fixed.concat(it.live).includes("aplus") && !it.expert.includes("aplus");
  const byPro = it.expert.includes("aplus");
  const imported = !madeByAi && !byPro && !remade;
  const pts = lossOf(a, "aplus");
  if (frozen) return null;

  const remove = () => {
    if (showingOriginal) {
      flow.setRemade(id, "aplus", { ...remade, original: false });
      onView?.("new");
      return notify({
        message: "Original A+ deleted. Your new A+ replaces it on Amazon with your next publish; the score doesn't change.",
        action: { label: "Undo", onClick: () => (flow.setRemade(id, "aplus", remade), onView?.("original")) },
      });
    }
    if (showingNew && remade?.original) {
      flow.setRemade(id, "aplus", undefined);
      return notify({ message: "New A+ deleted. Your original stays.", action: { label: "Undo", onClick: () => (flow.setRemade(id, "aplus", remade), onView?.("new")) } });
    }
    if (showingNew) {
      // The original was already deleted: this was the only A+ left
      flow.setRemade(id, "aplus", undefined);
      flow.removeAsset(id, "aplus");
      return notify({
        message: `A+ content deleted · −${pts} pts. It's removed from Amazon with your next publish.`,
        action: { label: "Undo", onClick: () => (flow.restoreAsset(id, "aplus"), flow.setRemade(id, "aplus", remade)) },
      });
    }
    flow.removeAsset(id, "aplus");
    const onAmazon = flow.liveAssets(id).aplus !== "none";
    notify({
      message: `A+ content deleted · −${pts} pts. ${onAmazon ? "It's removed from Amazon with your next publish." : "It won't be published."}`,
      action: { label: "Undo", onClick: () => flow.restoreAsset(id, "aplus") },
    });
  };

  const items: MenuItem[] = [];
  if (byPro && !showingNew) items.push(revisionItem(flow, notify, id, "aplus", "A+ content"));
  if ((madeByAi || showingNew) && !showingOriginal) {
    items.push({ label: "Edit text", icon: <Type aria-hidden="true" />, meta: "Free", onSelect: () => setTextOpen(true) });
    items.push({
      label: "Regenerate",
      icon: <RefreshCw aria-hidden="true" />,
      meta: "Free",
      onSelect: () => {
        flow.regenAsset(id, "aplus");
        notify({ tone: "success", message: "New A+ layout made, with the same words. Free; it waits for your review." });
      },
    });
  }
  if (imported && a.aplus === "basic")
    items.push({
      label: "Recreate as editable",
      icon: <CopyPlus aria-hidden="true" />,
      meta: "Free",
      onSelect: () => {
        clearAplusText(id);
        flow.remake(id, "aplus");
        onView?.("new");
        notify({ tone: "success", message: "Recreated as editable A+ content, with your words. Switch between New and Original to compare, then delete the one you don't want. Free; it waits for your review." });
      },
    });
  if (imported && a.aplus === "premium")
    items.push({ label: "Recreate as editable", icon: <CopyPlus aria-hidden="true" />, disabled: true, note: "Premium A+ is made by our team. Request changes with Pro touch." });
  items.push({ label: showingOriginal ? "Delete original" : showingNew && remade?.original ? "Delete new version" : "Delete", icon: <Trash2 aria-hidden="true" />, onSelect: remove });

  const info = showingNew
    ? "A+ content · Recreated by ListAI from your Amazon A+"
    : showingOriginal
      ? "A+ content · Original, from your Amazon listing"
      : byPro
        ? "A+ content · Made by our team with Pro touch"
        : madeByAi
          ? "A+ content · Made by ListAI"
          : "A+ content · From your Amazon listing";
  const edit = it.edits?.aplus;
  return (
    <>
      <ItemMenu
        infoInMenu
        className="pmb-stagetools pmb-reveal"
        label="A+ content"
        info={`${info}${edit && (madeByAi || showingNew) ? ` · edited: ${edit.toLowerCase()}` : ""}`}
        items={flow.revisionOf(id, "aplus").open ? [revisionItem(flow, notify, id, "aplus", "A+ content")] : items}
      />
      {textOpen && <APlusTextEditor id={id} onClose={() => setTextOpen(false)} />}
    </>
  );
}
