"use client";

import { useRef, useState } from "react";
import { Camera, CircleCheck, FolderUp, HardDrive, Smartphone, Upload } from "lucide-react";
import { Button } from "../marketplace/components/ui";
import { Modal } from "../marketplace/components/overlay";
import { useToast } from "../marketplace/components/toast";
import { useFlow } from "./store";
import { DesktopNote, useIsMobile } from "./mobile";
import { Thumb } from "./parts";

/**
 * Product angles come only from the seller: AI never invents product views, because Amazon requires
 * images to show the actual product. Three ways in: files or a folder from their computer, a cloud
 * drive, or a new shoot with Do My Shoot (Dresma's mobile camera app) when they have the product to hand.
 * Whatever arrives, ListAI checks it against Amazon's image rules and retouches it for free.
 *
 * One listing: photos go straight to it. Many listings: a folder is matched by SKU or ASIN in the file name.
 */
export function AddPhotos({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const flow = useFlow();
  const notify = useToast();
  const one = ids.length === 1 ? ids[0] : null;
  const [done, setDone] = useState<{ files: number; listings: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  const angleGap = (id: string) => Math.max(1, 3 - flow.pendingAssets(id).angles);
  // Score when the dialog opened, so the result can show the change.
  const [before] = useState(() => (one ? flow.pendingScore(one) : 0));
  const arrive = (files?: number) => {
    const n = files ?? ids.reduce((a, id) => a + angleGap(id), 0);
    flow.addPhotos(ids);
    setDone({ files: n, listings: ids.length });
  };
  const mobile = useIsMobile();
  const sub = one ? flow.state.items[one].category.sub.toLowerCase() : "";
  const pending = one ? flow.state.items[one].shoot : undefined;
  /** Shoot requests land in the Do My Shoot app; the listing waits for the photos to sync back. */
  const sendShoot = () => {
    ids.forEach((id) => flow.requestShoot(id, angleGap(id)));
    notify({
      message: one
        ? `Shoot sent to Do My Shoot. Open the app on your phone: it shows the ${angleGap(one) === 1 ? "angle" : `${angleGap(one)} angles`} to take, and the photos sync back here.`
        : `${ids.length} shoots sent to Do My Shoot. Each listing is waiting in the app; photos sync back on their own.`,
    });
    onClose();
  };
  const soon = (what: string) => notify({ message: `${what} isn't part of this prototype. Use "Simulate" to see the result.` });

  const title = one ? "Add product angles" : `Add product angles to ${ids.length} listings`;
  const description = one
    ? `${flow.product(one).name} · ${angleGap(one) === 1 ? "1 more angle" : `${angleGap(one)} more angles`} for full points`
    : "Only you have these photos. Shoppers want to see every side, and Amazon requires images to show the actual product.";

  if (done) {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title={`${done.files} photo${done.files > 1 ? "s" : ""} added${done.listings > 1 ? ` to ${done.listings} listings` : ""}`}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="pmb-photos__done">
          <CircleCheck aria-hidden="true" />
          <div>
            <p className="pm-body">
              ListAI checked {done.files > 1 ? "them" : "it"} against Amazon&apos;s image rules (white background on the main image, product filling the frame, 1000px or more) and retouched {done.files > 1 ? "them" : "it"} for free.
            </p>
            {one && (
              <p className="pm-caption pmb-gap-8">
                Score {before} → {flow.pendingScore(one)}. The listing is waiting for your review, like any other change.
              </p>
            )}
            {!one && <p className="pm-caption pmb-gap-8">They&apos;re waiting for your review, like any other change.</p>}
          </div>
        </div>
      </Modal>
    );
  }

  if (pending && one)
    return (
      <Modal open onClose={onClose} size="sm" title="Waiting for photos from Do My Shoot" description={flow.product(one).name}>
        <div className="pmb-photos">
          <p className="pm-body">
            A shoot for {pending.angles === 1 ? "1 angle" : `${pending.angles} angles`} is waiting in the Do My Shoot app on your phone. As soon as the photos are taken, they sync to this listing, get checked against Amazon&apos;s image rules and retouched for free.
          </p>
          <p className="pm-caption pmb-photos__sim">
            Prototype:{" "}
            <button className="pmb-link" onClick={() => arrive()}>
              Simulate the photos syncing from the app
            </button>
          </p>
          <Button
            onClick={() => {
              flow.cancelShoot(one);
              notify({ message: "Shoot request cancelled. It's removed from Do My Shoot." });
              onClose();
            }}
          >
            Cancel shoot request
          </Button>
        </div>
      </Modal>
    );

  // On a phone: the phone *is* the camera. Shoot with Do My Shoot or pick from the phone's photos.
  // Matching a folder to many listings is a desk job.
  if (mobile && !one)
    return (
      <Modal open onClose={onClose} size="sm" title={title} footer={<Button onClick={onClose}>Close</Button>}>
        <DesktopNote
          title="Add photos to many listings on your computer"
          text="Matching a folder of photos to listings by SKU needs a bigger screen. On your phone, open a listing and add its photos there, or shoot them with Do My Shoot."
        />
      </Modal>
    );
  if (mobile && one)
    return (
      <Modal open onClose={onClose} size="sm" title={title} description={description}>
        <div className="pmb-photos pmb-photos--phone">
          <Button variant="primary" icon={<Camera />} onClick={() => sendShoot()}>
            Shoot with Do My Shoot
          </Button>
          <Button icon={<Upload />} onClick={() => fileRef.current?.click()}>
            Choose from your photos
          </Button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files?.length && arrive(e.target.files.length)} />
          <p className="pm-caption">JPG or PNG, 1000px or more. Back, side and detail views work best. ListAI checks them against Amazon&apos;s image rules and retouches them for free.</p>
          <p className="pm-caption pmb-photos__sim">
            Prototype:{" "}
            <button className="pmb-link" onClick={() => arrive()}>
              Simulate {angleGap(one) === 1 ? "1 photo" : `${angleGap(one)} photos`} arriving
            </button>
          </p>
        </div>
      </Modal>
    );

  return (
    <Modal open onClose={onClose} title={title} description={description} className="pmb-pubmodal">
      <div className="pmb-photos">
        {!one && (
          <ul className="pmb-plan__list pmb-photos__list">
            {ids.slice(0, 3).map((id) => (
              <li key={id}>
                <Thumb size={32} name={flow.product(id).name} />
                <span className="pm-title-sm pmb-ellipsis">{flow.product(id).name}</span>
                <span className="pm-caption">{flow.state.items[id].sku ?? flow.product(id).asin}</span>
              </li>
            ))}
            {ids.length > 3 && <li className="pm-caption">and {ids.length - 3} more</li>}
          </ul>
        )}

        {/* 1. From their computer */}
        <section className="pmb-photos__opt" aria-labelledby="ph-up">
          <div className="pmb-photos__drop">
            <Upload aria-hidden="true" />
            <p id="ph-up" className="pm-title-sm">
              {one ? "Upload photos you already have" : "Upload a folder of photos"}
            </p>
            <p className="pm-caption">
              {one ? "JPG or PNG, 1000px or more. Back, side and detail views work best." : (
                <>
                  We match each file to its listing by the SKU or ASIN in its name, for example <code>B037RMAKG-back.jpg</code>.
                </>
              )}
            </p>
            <div className="pmb-photos__btns">
              <Button icon={<Upload />} onClick={() => fileRef.current?.click()}>
                Choose files
              </Button>
              <Button icon={<FolderUp />} onClick={() => folderRef.current?.click()}>
                Choose a folder
              </Button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files?.length && arrive(e.target.files.length)} />
            <input
              ref={folderRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              {...({ webkitdirectory: "" } as Record<string, string>)}
              onChange={(e) => e.target.files?.length && arrive(e.target.files.length)}
            />
          </div>
          <div className="pmb-photos__cloud">
            <span className="pm-caption">Or from</span>
            <Button size="sm" icon={<HardDrive />} onClick={() => soon("Connecting Google Drive")}>
              Google Drive
            </Button>
            <Button size="sm" icon={<HardDrive />} onClick={() => soon("Connecting Dropbox")}>
              Dropbox
            </Button>
          </div>
        </section>

        {/* 2. A new shoot, when they have the product: a request that appears in the Do My Shoot app (same account) */}
        <section className="pmb-photos__opt pmb-photos__shoot" aria-labelledby="ph-shoot">
          <div>
            <p id="ph-shoot" className="pm-title-sm pm-inline-icon">
              <Camera aria-hidden="true" /> Have the product with you? Shoot it with Do My Shoot
            </p>
            <p className="pm-caption">
              {one
                ? `We'll add a shoot for this listing to the Do My Shoot app on your phone (same Dresma account). It guides each missing angle using Amazon's image rules for ${sub}, and the photos sync back here on their own.`
                : `Each listing shows up in the Do My Shoot app on your phone as its own shoot, guided by Amazon's image rules. Photos sync back to the right listing on their own.`}
            </p>
            <div className="pmb-photos__btns">
              <Button size="sm" variant="primary" icon={<Smartphone />} onClick={() => sendShoot()}>
                {one ? "Send to Do My Shoot" : `Send ${ids.length} shoots to Do My Shoot`}
              </Button>
            </div>
          </div>
          <div className="pmb-photos__get">
            <FakeQr />
            <span className="pm-caption">No app yet? Scan to install</span>
          </div>
        </section>

        <p className="pm-caption pmb-photos__sim">
          Prototype:{" "}
          <button className="pmb-link" onClick={() => arrive()}>
            {one ? `Simulate ${angleGap(one) === 1 ? "1 photo" : `${angleGap(one)} photos`} arriving` : `Simulate a folder for all ${ids.length} listings`}
          </button>
        </p>
      </div>
    </Modal>
  );
}

/** A stand-in QR code (deterministic pattern with the three finder squares). */
function FakeQr() {
  const n = 21;
  const cells: [number, number][] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) continue;
      if (Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 > 0.52) cells.push([x, y]);
    }
  return (
    <svg className="pmb-qr" viewBox={`-1 -1 ${n + 2} ${n + 2}`} role="img" aria-label="QR code to open Do My Shoot on your phone">
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="var(--pm-surface)" />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
      <Finder x={0} y={0} />
      <Finder x={n - 7} y={0} />
      <Finder x={0} y={n - 7} />
    </svg>
  );
}

function Finder({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width={7} height={7} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="var(--pm-surface)" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="currentColor" />
    </>
  );
}
