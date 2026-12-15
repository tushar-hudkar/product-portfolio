// The homepage Maayka chapter's stage. Maayka's own warm dark, Fraunces + General Sans and kolam (from /work/maayka-n-mills),
// with a placeholder while the website is built. Still, no animation: the homepage already has one live demo.
import { Fraunces } from "next/font/google";
import { GeneralSans } from "@/components/general-sans";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], display: "swap" });

// The turning kolam from the Maayka logo: one free-hand line around four dots.
const KOLAM = "M32 32C31 21 22 11 15 17S20 31 32 32C43 31 53 22 47 15S33 20 32 32C33 43 42 53 49 47S44 33 32 32C21 33 11 42 17 49S31 44 32 32Z";
const DOTS: [number, number][] = [[22, 22], [42, 22], [42, 42], [22, 42]];

function LockIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2.5" y="7" width="11" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function MaaykaStage() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#14120f] text-[#f3ede4] lg:h-[533px]">
      <GeneralSans />
      <div className="grid h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Brand */}
        <div className="flex flex-col justify-center px-8 pt-12 pb-10 sm:px-12 lg:py-0">
          <svg viewBox="8 8 48 48" className="h-12 w-12 text-[#93c9a4]" aria-hidden>
            <path d={KOLAM} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" fill="currentColor" />)}
          </svg>
          <p
            className={`${fraunces.className} mt-7 max-w-[13ch] text-[40px] leading-[1.02] tracking-[-0.02em] xl:text-[46px]`}
            style={{ fontVariationSettings: '"SOFT" 60, "opsz" 144' }}
          >
            Food from the home every woman <em className="block text-[#93c9a4]">goes back to.</em>
          </p>
          <p className="mt-6 font-['General_Sans'] font-medium text-[11px] tracking-[0.14em] text-[#918879] uppercase">Maayka n Mills™</p>
        </div>

        {/* The website is still being built, so: a store-shaped placeholder. Not a link (only "See the project" goes to the project);
            hovering the frame says why it is empty. */}
        <div className="flex flex-col items-center justify-center px-8 pb-12 sm:px-12 lg:py-0">
          <p className="sr-only">Maayka n Mills website: in progress, coming soon.</p>
          <div className="relative w-full max-w-[460px]" aria-hidden>
          <div className="group/site relative w-full overflow-hidden rounded-xl border border-[#332d26] bg-[#1c1915]">
            <div className="flex h-8 items-center gap-1.5 border-b border-[#332d26] px-3.5">
              <i className="size-2 rounded-full bg-[#3a342c]" />
              <i className="size-2 rounded-full bg-[#3a342c]" />
              <i className="size-2 rounded-full bg-[#3a342c]" />
            </div>
            <div className="space-y-3 p-5 transition-opacity duration-300 group-hover/site:opacity-40 motion-reduce:transition-none">
              <div className="flex items-center justify-between">
                <span className="h-2 w-20 rounded-sm bg-[#2b2620]" />
                <span className="h-2 w-32 rounded-sm bg-[#2b2620]" />
              </div>
              <div className="h-14 rounded-md bg-[#24201b] sm:h-24" />
              <div className="grid grid-cols-3 gap-3">
                <div className="h-20 rounded-md bg-[#24201b] sm:h-36" />
                <div className="h-20 rounded-md bg-[#24201b] sm:h-36" />
                <div className="h-20 rounded-md bg-[#24201b] sm:h-36" />
              </div>
            </div>
            <span className="pointer-events-none absolute top-1/2 left-1/2 inline-flex -translate-x-1/2 -translate-y-[calc(50%-2px)] items-center gap-2 font-['General_Sans'] text-[13px] font-medium whitespace-nowrap text-[#d8cfc3] opacity-0 transition-[opacity,translate] duration-300 group-hover/site:-translate-y-1/2 group-hover/site:opacity-100 motion-reduce:transition-none">
              <LockIcon size={14} /> Website in progress
            </span>
          </div>
          {/* On desktop the label hangs below the frame, so the frame itself centres with the headline. */}
          <p className="mt-6 flex w-full items-center gap-2.5 lg:absolute lg:top-full font-['General_Sans'] font-medium text-[11px] tracking-[0.14em] text-[#b8aea2] uppercase">
            {/* A soft pulse: work is happening right now. Maayka's own green; still for reduced motion. */}
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#93c9a4] opacity-60 [animation-duration:2s] motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-[#93c9a4]" />
            </span>
            Coming soon
          </p>
          </div>
        </div>
      </div>
    </div>
  );
}
