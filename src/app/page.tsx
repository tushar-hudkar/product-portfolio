import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { Hero } from "@/components/home/hero";
import { Belief, SelectedWork } from "@/components/home/selected-work";
import { CaseStudyIndex } from "@/components/home/case-study-index";

export const metadata: Metadata = pageMetadata({ description: site.description, path: "/" });

// Homepage ("Live product" direction, 2026-12): who I am and what I do, then the work itself (live demos of the
// products), the case study index, and one belief. The rest of "how I think" (beliefs, questions, process) is on About.
export default function Home() {
  return (
    <>
      <Hero />
      <SelectedWork />
      <CaseStudyIndex />
      <Belief />
      {/* Without JavaScript nothing would fade the stage images in (FadeImage starts them transparent).
          Last on purpose: after a navigation Next scrolls to the page's first element, and a hidden one sends it off by
          the header's height. */}
      <noscript>
        <style>{"img[data-fade]{opacity:1!important}"}</style>
      </noscript>
    </>
  );
}
