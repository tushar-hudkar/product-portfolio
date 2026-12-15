/*
 * The logo mark (chosen 2026-12-15): a site-green square with lowercase "th" cut out of it. The letters hug the
 * bottom-left: the t's crossbar runs out through the left edge and both letters run off the bottom. Top-left and
 * bottom-right corners rounded, the other two square.
 *
 * One outlined vector path (Mona Sans Bold "th" converted to shapes and subtracted from the square), so it looks the
 * same in every browser and never waits on the web font. Master file: public/brand/th-mark.svg; favicon: app/icon.svg.
 * The letters are holes, so they show whatever is behind. Colour follows --wordmark (brighter green in dark scopes).
 */
export const TH_MARK_PATH =
  "M0 57.02L0 15Q0 0 15 0L100 0L100 85Q100 100 85 100L78.36 100L78.36 74.47Q78.36 69.52 77.18 66.04Q76.01 62.55 73.9 60.4Q71.79 58.24 68.96 57.25Q66.13 56.25 62.83 56.25Q58.21 56.25 54.43 58.42Q50.66 60.6 48.88 64.98L48.31 64.98L48.31 41.22L36.28 41.22L36.28 100L32.29 100L32.29 91.2L27.14 91.2Q25.39 91.2 24.4 90.42Q23.4 89.65 23.4 87.62L23.4 66.74L32.25 66.74L32.25 57.02L23.38 57.02L23.38 43.89L11.35 45.04L11.35 57.02ZM66.31 100L48.31 100L48.31 76.54Q48.31 73.75 49.46 71.39Q50.61 69.02 52.77 67.54Q54.93 66.07 58.02 66.07Q60.96 66.07 62.77 67.26Q64.57 68.46 65.44 70.91Q66.31 73.37 66.31 77.07ZM0 100L0 66.74L11.35 66.74L11.35 89.82Q11.35 95.67 14.05 98.33Q15.1 99.37 16.6 100Z";

export function ThMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 100 100" className={`shrink-0 ${className}`}>
      <path d={TH_MARK_PATH} fill="var(--wordmark)" />
    </svg>
  );
}
