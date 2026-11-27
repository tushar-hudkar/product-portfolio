import type { Metadata } from "next";
import { MarketplacePrototypeB } from "@/prototype/marketplace-v2/prototype";

export const metadata: Metadata = {
  title: "Marketplace Listing prototype",
  robots: { index: false, follow: false },
};

/** The Marketplace Listing prototype, full screen. It will later sit inside the case study. */
export default function MarketplacePrototypePage() {
  return <MarketplacePrototypeB className="pm-fullscreen" />;
}
