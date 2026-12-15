"use client";

import { CursorClick } from "@phosphor-icons/react";

/*
 * A very light "click to try" line at the top centre of a stage. Put it inside the clickable element, which needs
 * `relative` and `group/hint`. It fades in while the mouse is over the stage (or the stage has keyboard focus) and
 * stays still: a label that chased the cursor felt nagging. Touch screens don't hover, so they never see it.
 */
/* `color`: the text colour. 60% white passes AA on the dark stages; a stage that turns green on hover needs ~90%. */
export function CursorHint({ label, color = "text-white/60" }: { label: string; color?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute top-2.5 left-1/2 z-30 inline-flex -translate-x-1/2 -translate-y-0.5 items-center gap-1.5 text-[12px] whitespace-nowrap ${color} opacity-0 transition-[opacity,translate] duration-300 group-hover/hint:translate-y-0 group-hover/hint:opacity-100 group-focus-visible/hint:translate-y-0 group-focus-visible/hint:opacity-100 motion-reduce:transition-none`}
    >
      <CursorClick size={14} weight="regular" />
      {label}
    </span>
  );
}
