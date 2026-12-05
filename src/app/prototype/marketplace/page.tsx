import type { Metadata } from "next";
import { MarketplacePrototype } from "@/prototype/marketplace/flow/prototype";

export const metadata: Metadata = {
  title: "Marketplace Listing prototype",
  robots: { index: false, follow: false },
};

/** The Marketplace Listing prototype, full screen. It will later sit inside the case study. */
export default function MarketplacePrototypePage() {
  return <MarketplacePrototype className="pm-fullscreen" />;
}
