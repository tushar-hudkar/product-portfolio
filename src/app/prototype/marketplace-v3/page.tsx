import type { Metadata } from "next";
import { MarketplacePrototypeV3 } from "@/prototype/marketplace-v3/flow/prototype";

export const metadata: Metadata = {
  title: "Marketplace Listing prototype (v3 experiment)",
  robots: { index: false, follow: false },
};

/** Visual experiment: same flow, copy and interactions as /prototype/marketplace, new look and feel. */
export default function MarketplacePrototypeV3Page() {
  return <MarketplacePrototypeV3 className="pm-fullscreen" />;
}
