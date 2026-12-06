"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, CircleCheck, Download, FileSpreadsheet, ImageUp, Upload } from "../core/components/icons";
import { Button, ScoreRing, cx } from "../core/components/ui";
import { Checkbox, Spinner } from "../core/components/controls";
import { Modal } from "../core/components/overlay";
import { useToast } from "../core/components/toast";
import { imagesFor, itemFor } from "./catalog";
import { adviceFor, brandForName, categoryFor, kitOf, csvProduct, csvRows, issuesOf, poolLabel, scoreOf, sellerCentralPool, uploadedAssets, uploadedProduct, type PoolKind } from "./data";
import { DesktopNote, useIsMobile } from "./mobile";
import { useFlow } from "./store";
import { CategoryTag, FixIcon, ListAIIcon, Thumb } from "./parts";

/** Steps that tick by while the AI works; calls onDone after the last one. */
function useSteps(active: boolean, count: number, ms = 700) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active || step >= count) return;
    const t = setTimeout(() => setStep((s) => s + 1), ms);
    return () => clearTimeout(t);
  }, [active, step, count, ms]);
  return step;
}

function StepList({ steps, step }: { steps: string[]; step: number }) {
  return (
    <ol className="pmb-scan">
      {steps.map((s, i) => (
        <li key={s} className={cx(i < step && "is-done", i === step && "is-active")}>
          <span className="pmb-scan__dot">{i < step ? <Check aria-hidden="true" /> : i === step ? <Spinner size={12} /> : null}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

/* ── 1. Import more from Seller Central (main path) ───── */

const importSteps = (n: number) => [`Reading ${n} listing${n > 1 ? "s" : ""} from Seller Central`, "Detecting category and sub-category", "Finding missing details, images and A+", "Scoring and ranking recommendations"];

export function ImportMoreModal({ onClose }: { onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const pool = sellerCentralPool.filter((x) => !flow.state.items[x.p.id]);
  const [sel, setSel] = useState<string[]>(() => pool.filter((x) => x.kind === "new").map((x) => x.p.id));
  const [running, setRunning] = useState(false);
  const steps = importSteps(sel.length || 1);
  const step = useSteps(running, steps.length);
  const done = running && step >= steps.length;

  useEffect(() => {
    if (!done) return;
    const list = pool.filter((x) => sel.includes(x.p.id));
    flow.addListings(
      list.map((x) => ({ p: x.p, source: "amazon", draft: x.kind === "draft", sku: x.kind === "draft" ? `MYK-${x.p.id.slice(2).padStart(4, "0")}` : undefined })),
      `Imported ${list.length} listing${list.length > 1 ? "s" : ""} from Seller Central`,
    );
    notify({ tone: "success", message: `${list.length} listings imported, categorised and scored.` });
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const groups: PoolKind[] = ["new", "inactive", "draft"];

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Import more from Seller Central"
      description="Listings on your Seller Central account that aren't in Dresma yet."
      footer={
        pool.length ? (
          <>
            <span className="pm-caption pmb-grow">Drafts stay out of your catalogue score until they&apos;re published.</span>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!sel.length} aria-busy={running || undefined} icon={running ? <Spinner size={14} /> : undefined} onClick={() => !running && setRunning(true)}>
              {running ? "Importing…" : `Import and score ${sel.length}`}
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      {!pool.length ? (
        <div className="pmb-blank is-flat">
          <CircleCheck className="pmb-ok" aria-hidden="true" />
          <p className="pm-title-sm">Everything on Seller Central is already in Dresma.</p>
        </div>
      ) : running ? (
        <StepList steps={steps} step={step} />
      ) : (
        <div className="pmb-import">
          {groups.map((g) => {
            const list = pool.filter((x) => x.kind === g);
            if (!list.length) return null;
            const all = list.every((x) => sel.includes(x.p.id));
            const some = list.some((x) => sel.includes(x.p.id));
            return (
              <section key={g} className="pmb-import__group">
                <div className="pmb-import__head">
                  <Checkbox
                    label={`${poolLabel[g]} (${list.length})`}
                    checked={all}
                    indeterminate={some && !all}
                    onChange={(v) => setSel((s) => (v ? [...new Set([...s, ...list.map((x) => x.p.id)])] : s.filter((id) => !list.some((x) => x.p.id === id))))}
                  />
                  {g === "draft" && <span className="pm-caption">Skipped at first import</span>}
                </div>
                <ul>
                  {list.map((x, i) => (
                    <li key={x.p.id}>
                      <Checkbox
                        label={x.p.name}
                        hideLabel
                        checked={sel.includes(x.p.id)}
                        onChange={() => setSel((s) => (s.includes(x.p.id) ? s.filter((id) => id !== x.p.id) : [...s, x.p.id]))}
                      />
                      <Thumb size={32} name={x.p.name} />
                      <span className="pmb-import__name">
                        <span className="pm-title-sm pmb-ellipsis">{x.p.name}</span>
                        <span className="pm-caption">{x.p.asin ? <>ASIN <span className="pmb-id">{x.p.asin}</span></> : "No ASIN yet"}</span>
                      </span>
                      <CategoryTag c={categoryFor(x.p.name, 100 + i)} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

/* ── 2. Upload product photos: ListAI writes the listing ──── */

export function UploadPhotosModal({ onClose }: { onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const exists = !!flow.state.items[uploadedProduct.id];
  const [phase, setPhase] = useState<"drop" | "files" | "ai">(exists ? "ai" : "drop");
  const kit = kitOf(brandForName(uploadedProduct.name));
  const cat = categoryFor(uploadedProduct.name, 3);
  const steps = ["Recognising the product and sorting your photos into angles and lifestyle", `Detecting category: ${cat.main} › ${cat.sub} (${cat.confidence}%)`, `Writing title, bullets and details in ${kit.name}'s voice`, "Scoring and finding what's still missing"];
  const step = useSteps(phase === "ai" && !exists, steps.length, 850);
  const done = exists || step >= steps.length;
  const up = itemFor(uploadedProduct.name);
  const upSet = imagesFor(up);
  const photos = [upSet.main, upSet.angles[1].src, upSet.lifestyle[0].src];

  const add = (edit: boolean) => {
    if (!exists) {
      flow.addListings([{ p: uploadedProduct, source: "upload", draft: true, assets: uploadedAssets, sku: "MYK-NEW-01" }]);
      notify({ tone: "success", message: `${uploadedProduct.name} added as a draft.` });
    }
    onClose();
    if (edit) flow.openEditor(uploadedProduct.id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Create a listing from photos"
      description="Add a few photos of one product. ListAI recognises it, picks the category and writes the listing in your brand."
      footer={
        phase === "files" ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="ai" icon={<ListAIIcon />} onClick={() => setPhase("ai")}>
              Create listing with ListAI
            </Button>
          </>
        ) : phase === "ai" && done ? (
          <>
            <Button onClick={() => add(false)}>{exists ? "Close" : "Save as draft"}</Button>
            <Button variant="primary" onClick={() => add(true)}>
              Open in editor
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Cancel</Button>
        )
      }
    >
      {phase === "drop" && (
        <button className="pmb-drop" onClick={() => setPhase("files")}>
          <ImageUp aria-hidden="true" />
          <span className="pm-title-sm">Drop product photos here, or click to use sample photos</span>
          <span className="pm-caption">JPG or PNG · up to 9 photos of the same product · plain backgrounds work best</span>
        </button>
      )}
      {phase !== "drop" && (
        <div className="pmb-upl">
          <ul className="pmb-upl__photos">
            {photos.map((src) => (
              <li key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" />
              </li>
            ))}
          </ul>
          {phase === "ai" && !done && <StepList steps={steps} step={step} />}
          {phase === "ai" && done && (
            <div className="pmb-upl__result">
              <ScoreRing value={scoreOf(uploadedAssets)} size={72} />
              <div>
                <p className="pm-title-sm">{uploadedProduct.name}</p>
                <CategoryTag c={cat} />
                <p className="pm-caption">Your 3 photos became 2 angles and a lifestyle view. Title and description written in {kit.name}&apos;s voice, with keywords. Still to add:</p>
                <ul className="pmb-upl__missing">
                  {issuesOf(uploadedAssets).map((f) => {
                    const adv = adviceFor(uploadedAssets, f);
                    return (
                      <li key={f}>
                        <FixIcon id={f} /> {adv.label} <span className="pmb-ai-text">+{adv.gain}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="pm-caption">Saved as a draft. It joins your catalogue score once it&apos;s published to Amazon.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ── 3. Bulk upload: spreadsheet + images ─────────────── */

export function BulkUploadModal({ onClose }: { onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const exists = !!flow.state.items["csv1"];
  const [phase, setPhase] = useState<"drop" | "check" | "ready">("drop");
  const step = useSteps(phase === "check", 3, 600);
  const checked = phase === "check" && step >= 3;
  const ok = csvRows.map((r, i) => ({ ...r, i })).filter((r) => !r.problem);
  const bad = csvRows.filter((r) => r.problem);
  const mobile = useIsMobile();

  const importRows = () => {
    flow.addListings(ok.map((r) => ({ p: csvProduct(r.i), source: "csv", draft: true, sku: r.sku })));
    notify({ tone: "success", message: `${ok.length} drafts created from products_nov.csv.` });
    onClose();
  };

  if (mobile)
    return (
      <Modal open onClose={onClose} size="sm" title="Bulk upload" footer={<Button onClick={onClose}>Close</Button>}>
        <DesktopNote
          title="Bulk upload works on your computer"
          text="Checking a spreadsheet row by row needs a bigger screen. On your phone you can create a listing from photos, one product at a time."
        />
      </Modal>
    );

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Bulk upload"
      description="For many SKUs at once: one row per product, images matched by SKU."
      footer={
        checked ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={importRows}>
              Import {ok.length} as drafts
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>{exists ? "Close" : "Cancel"}</Button>
        )
      }
    >
      {exists ? (
        <div className="pmb-blank is-flat">
          <CircleCheck className="pmb-ok" aria-hidden="true" />
          <p className="pm-title-sm">products_nov.csv has already been imported.</p>
        </div>
      ) : phase === "drop" ? (
        <div className="pmb-bulkup">
          <button className="pmb-drop" onClick={() => setPhase("check")}>
            <FileSpreadsheet aria-hidden="true" />
            <span className="pm-title-sm">Drop a CSV or Excel file with an images folder, or click to use a sample</span>
            <span className="pm-caption">Required: SKU, product name, price, main image. Everything else ListAI can fill.</span>
          </button>
          <button className="pmb-link" onClick={() => notify({ message: "Template download isn't part of this prototype." })}>
            <Download aria-hidden="true" /> Download template
          </button>
        </div>
      ) : !checked ? (
        <StepList steps={["Reading products_nov.csv · 24 rows", "Matching 61 images to SKUs", "Checking required fields"]} step={step} />
      ) : (
        <div className="pmb-csv">
          <p className="pm-title-sm pm-inline-icon">
            <Upload aria-hidden="true" /> products_nov.csv · {csvRows.length} rows
          </p>
          <ul className="pmb-csv__sum">
            <li className="is-ok">
              <CircleCheck aria-hidden="true" /> <strong>{ok.length}</strong> ready to import
            </li>
            <li className="is-warn">
              <CircleAlert aria-hidden="true" /> <strong>{bad.length}</strong> need attention
            </li>
          </ul>
          <ul className="pmb-csv__bad">
            {bad.map((r) => (
              <li key={r.sku}>
                <span className="pm-title-sm">{r.sku}</span> {r.name} <span className="pmb-csv__err">{r.problem}</span>
              </li>
            ))}
          </ul>
          <p className="pm-caption">Rows that need attention are skipped. Fix them in the file and upload again. Imported products arrive as drafts, with categories and scores from ListAI.</p>
        </div>
      )}
    </Modal>
  );
}
