"use client";

import { useSyncExternalStore } from "react";
import { Link2, Monitor } from "../core/components/icons";
import { Button, cx } from "../core/components/ui";
import { useToast } from "../core/components/toast";

/**
 * Mobile is a companion: only what's important *and* easy on a phone is designed for it
 * (see what needs you, review and approve, fix a rejection, add photos, one-tap AI fixes, publish).
 * Desk jobs show a clear "open this on your computer" message instead of a squeezed version.
 */
const QUERY = "(max-width: 767px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/**
 * The message for a desk job on a phone: what needs the bigger screen and why (one line),
 * what the seller can still do here, and one way to continue (copy the link).
 */
export function DesktopNote({ title, text, compact, className }: { title: string; text: string; compact?: boolean; className?: string }) {
  const notify = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify({ tone: "success", message: "Link copied. Open it on your computer to carry on." });
    } catch {
      notify({ tone: "error", message: "Couldn't copy the link. Open Dresma on your computer and find this listing there." });
    }
  };
  return (
    <div className={cx("pmb-desknote", compact && "is-compact", className)} role="note">
      <Monitor aria-hidden="true" />
      <div>
        <p className="pm-title-sm">{title}</p>
        <p className="pm-caption">{text}</p>
        <Button size="sm" icon={<Link2 />} onClick={copy}>
          Copy link
        </Button>
      </div>
    </div>
  );
}
