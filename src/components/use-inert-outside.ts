"use client";

import { useEffect, type RefObject } from "react";

/**
 * While a full-screen dialog is open, everything else on the page becomes `inert`: Tab can't leave the dialog and
 * screen readers don't read the page behind it. Only the attributes this hook added are removed on close.
 */
export function useInertOutside(dialog: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = dialog.current;
    if (!active || !el) return;
    const others = [...document.body.children].filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c !== el && !c.contains(el) && !c.hasAttribute("inert"),
    );
    others.forEach((c) => c.setAttribute("inert", ""));
    return () => others.forEach((c) => c.removeAttribute("inert"));
  }, [dialog, active]);
}
