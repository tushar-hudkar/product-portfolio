"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";

/*
 * next/image that fades in once its file has arrived, instead of snapping from an empty frame to the picture.
 * On a cold first visit the stage images arrive 200–500ms after the page, and that snap read as a flicker.
 * An image that is already loaded (cache, or loaded before React hydrated) shows at once with no fade.
 */
export function FadeImage({ className = "", onLoad, alt, ...props }: ImageProps) {
  const [ready, setReady] = useState(false);
  // Catches images that finished before hydration, when onLoad has already fired.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setReady(true);
  }, []);
  return (
    <Image
      {...props}
      alt={alt}
      ref={ref}
      data-fade
      onLoad={(e) => {
        setReady(true);
        onLoad?.(e);
      }}
      className={`${className} transition-opacity duration-300 ease-out motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
