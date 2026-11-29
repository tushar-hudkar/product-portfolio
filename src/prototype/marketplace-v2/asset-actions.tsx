"use client";

import { Pencil, RefreshCw, Replace, Trash2 } from "lucide-react";
import { useToast } from "../marketplace/components/toast";
import { scoreOf, type Assets, type FixId, type Img } from "./data";
import { useFlow } from "./store";
import { EditPanel, ItemMenu, type MenuItem } from "./item-menu";
import { revisionItem } from "./revisions";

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
export function AssetActions({ id, img, frozen }: { id: string; img: Img; frozen: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const f = kindFix[img.kind];
  const origin = originOf(img, it.expert);
  const edit = it.edits?.[img.key];
  const name = kindName[img.kind];

  const chips =
    origin === "ai"
      ? ["Warmer light", "Different setting", "Closer crop", "Use brand colours"]
      : img.kind === "infographic"
        ? ["Shorter text", "Use brand colours", "Bigger product"]
        : ["Crop tighter", "Straighten", "Brighten", "Clean background"];

  const applyEdit = (text: string) => {
    flow.editAsset(id, img.key, text);
    notify({ message: `${name} edited with ListAI: “${text}”. Free; it waits for your review.` });
  };
  const remove = () => {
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
  if (origin === "pro") items.push(revisionItem(flow, notify, id, f, name));
  else if (img.kind !== "video")
    items.push({
      label: origin === "ai" ? "Edit with ListAI" : "Edit",
      icon: <Pencil aria-hidden="true" />,
      meta: "Free",
      panel: (close) => (
        <EditPanel
          hint={origin === "ai" ? "Describe a change, or pick one. Free." : "Light edits that keep the product exactly as it is. Free."}
          chips={chips}
          placeholder={origin === "ai" ? "e.g. a café table instead of a sofa" : "e.g. remove the crease on the sleeve"}
          onApply={(t) => {
            close();
            applyEdit(t);
          }}
        />
      ),
    });
  if (origin === "ai")
    items.push({
      label: "Regenerate",
      icon: <RefreshCw aria-hidden="true" />,
      meta: "Free",
      onSelect: () => {
        flow.regenAsset(id, f);
        notify({ message: `New ${name.toLowerCase()} made. Free; it waits for your review.` });
      },
    });
  if (f === "angle") items.push({ label: "Replace with your photo", icon: <Replace aria-hidden="true" />, onSelect: () => document.getElementById(`replace-${img.key}`)?.click() });
  if (img.kind !== "main") items.push({ label: "Delete", icon: <Trash2 aria-hidden="true" />, onSelect: remove });

  return (
    <>
      {/* While our team revises it, this item only shows the revision (no edit or delete); the rest of the listing stays editable */}
      <ItemMenu className="pmb-stagetools pmb-reveal" label={name} info={`${name} · ${originText[origin]}${edit ? ` · edited: ${edit.toLowerCase()}` : ""}`} items={frozen ? [] : flow.revisionOf(id, f).open ? [revisionItem(flow, notify, id, f, name)] : items} />
      {f === "angle" && (
        <input
          id={`replace-${img.key}`}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            if (!e.target.files?.length) return;
            flow.editAsset(id, img.key, "Replaced with your photo");
            notify({ message: `${name} replaced. ListAI checked it against Amazon's image rules and retouched it for free.` });
          }}
        />
      )}
    </>
  );
}

/** A+ actions: AI-made Basic A+ can be regenerated (free); any A+ can be deleted. */
export function APlusActions({ id, frozen }: { id: string; frozen: boolean }) {
  const flow = useFlow();
  const notify = useToast();
  const it = flow.state.items[id];
  const a = flow.pendingAssets(id);
  const madeByAi = a.aplus === "basic" && it.fixed.concat(it.live).includes("aplus") && !it.expert.includes("aplus");
  const pts = lossOf(a, "aplus");
  if (frozen) return <ItemMenu className="pmb-stagetools pmb-reveal" label="A+ content" info="A+ content" items={[]} />;
  const items: MenuItem[] = [
    ...(it.expert.includes("aplus") ? [revisionItem(flow, notify, id, "aplus", "A+ content")] : []),
    ...(madeByAi
      ? [
          {
            label: "Regenerate",
            icon: <RefreshCw aria-hidden="true" />,
            meta: "Free",
            onSelect: () => {
              flow.regenAsset(id, "aplus");
              notify({ message: "New A+ modules made. Free; they wait for your review." });
            },
          },
        ]
      : []),
    {
      label: "Delete",
      icon: <Trash2 aria-hidden="true" />,
      onSelect: () => {
        flow.removeAsset(id, "aplus");
        const onAmazon = flow.liveAssets(id).aplus !== "none";
        notify({
          message: `A+ content deleted · −${pts} pts. ${onAmazon ? "It's removed from Amazon with your next publish." : "It won't be published."}`,
          action: { label: "Undo", onClick: () => flow.restoreAsset(id, "aplus") },
        });
      },
    },
  ];
  const info = it.expert.includes("aplus") ? "A+ content · Made by our team with Pro touch" : madeByAi ? "A+ content · Made by ListAI" : "A+ content · From your Amazon listing";
  return <ItemMenu className="pmb-stagetools pmb-reveal" label="A+ content" info={info} items={flow.revisionOf(id, "aplus").open ? [revisionItem(flow, notify, id, "aplus", "A+ content")] : items} />;
}
