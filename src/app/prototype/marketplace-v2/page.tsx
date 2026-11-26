import type { Metadata } from "next";
import { MarketplacePrototypeB } from "@/prototype/marketplace-v2/prototype";

export const metadata: Metadata = {
  title: "Marketplace Listing prototype · Flow B",
  robots: { index: false, follow: false },
};

/** Flow B: an alternative take on the listing flow, for comparison with Flow A. */
export default function MarketplacePrototypeBPage() {
  return (
    <MarketplacePrototypeB className="pm-fullscreen" />
  );
}
