"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Instrument_Sans, Poppins } from "next/font/google";
import { ToastProvider, useToast } from "../core/components/toast";
import { LayerProvider } from "../core/components/overlay";
import { Header } from "../core/shell/header";
import { Sidebar, useSidebarCollapse } from "../core/shell/sidebar";
import { HomeScreen } from "../core/screens/home";
import { StoreProvider, useStore, type ScreenId } from "../core/store";
import { cx } from "../core/components/ui";
import { ProfileProvider } from "../core/data/profile";
import { FlowProvider, useFlow } from "./store";
import { Workspace } from "./workspace";
import "../core/styles/tokens.css";
import "../core/styles/components.css";
import "../core/styles/overlays.css";
import "../core/styles/shell.css";
import "../core/styles/home.css";
import "../core/styles/detail.css";
import "./flow-b.css";
import "./v3.css";

const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--pm-font-ui", display: "swap" });
/** Listing-brand type for images ListAI draws, never the app's UI. Poppins is a stand-in to make the prototype feel real; it is not Maayka's typeface. */
const brandType = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pmb-font-brand", display: "swap" });

/**
 * Flow B: same product, shell and homepage as Flow A; the Amazon Listing area is redesigned
 * as one AI-led page (health, recommendations, listings) with focused review and editor views.
 */
function App() {
  const { state, go: setScreen } = useStore();
  const flow = useFlow();
  const screen: ScreenId = state.screen === "product" ? "listing" : state.screen;
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, toggleSidebar] = useSidebarCollapse(screen === "home");
  const mainRef = useRef<HTMLElement>(null);
  const notify = useToast();

  const go = useCallback(
    (s: ScreenId) => {
      setScreen(s);
      setMenuOpen(false);
    },
    [setScreen],
  );

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [screen, flow.state.stage]);

  const hint = useCallback(
    (_id: string, label: string) =>
      notify({
        message: `${label} isn't part of this prototype. The flow starts at Amazon Listing.`,
        action: screen === "listing" ? undefined : { label: "Open Amazon Listing", onClick: () => go("listing") },
      }),
    [notify, go, screen],
  );

  const navigate = useCallback(
    (id: string, label: string) => {
      if (id === "home") go("home");
      else if (id === "amazon-listing") {
        go("listing");
        if (flow.state.stage !== "catalogue") flow.setStage("catalogue");
      } else hint(id, label);
    },
    [go, hint, flow],
  );

  return (
    <div className={cx("pm-app", collapsed && "is-collapsed")}>
      <Header menuOpen={menuOpen} onMenu={() => setMenuOpen((o) => !o)} collapsed={collapsed} onToggleSidebar={toggleSidebar} onHome={() => go("home")} onAction={hint} />
      <Sidebar screen={screen} open={menuOpen} collapsed={collapsed} onNavigate={navigate} />
      <div className={cx("pm-scrim", menuOpen && "is-open")} onClick={() => setMenuOpen(false)} aria-hidden="true" />
      <main ref={mainRef} className="pm-main">
        {screen === "home" && <HomeScreen onOpenListing={() => go("listing")} onHint={hint} />}
        {screen === "listing" && <Workspace />}
      </main>
    </div>
  );
}

const profile = {
  user: { name: "Preeti Hudkar", firstName: "Preeti", email: "preeti@maayka.co.in" },
  workspace: { brand: "Maayka", plan: "Growth" },
  /** Flow B's name for expert work: a Pro touch order sits "With Pro touch". */
  statusLabels: { protouch: "With Pro touch" },
  /** Out of Maayka's 24 listings. */
  gaps: [
    { label: "No lifestyle images", count: 17 },
    { label: "Missing A+ content", count: 19 },
    { label: "Fewer than 3 angles", count: 14 },
  ],
  projects: [
    { id: "p1", name: "Summer dress drop", type: "Lifestyle Images", products: 6, status: "processing" as const, progress: 68, updated: "Just now" },
    { id: "p2", name: "Handbag A+ refresh", type: "Amazon A+", products: 4, status: "review" as const, updated: "2h ago" },
    { id: "p3", name: "Kidswear on-model", type: "On Model Studio Shots", products: 12, status: "protouch" as const, updated: "Yesterday" },
    { id: "p4", name: "Footwear infographics", type: "Infographics", products: 9, status: "published" as const, updated: "3 days ago" },
    { id: "p5", name: "Denim & tees retouch", type: "Image Retouching", products: 15, status: "published" as const, updated: "Last week" },
  ],
};

export function MarketplacePrototypeV3({ className }: { className?: string }) {
  return (
    <div className={cx("pm", "pmb-root", "pmv3", instrument.variable, brandType.variable, className)}>
      <ProfileProvider value={profile}>
        <StoreProvider>
          <FlowProvider>
            <ToastProvider>
              <LayerProvider>
                <App />
              </LayerProvider>
            </ToastProvider>
          </FlowProvider>
        </StoreProvider>
      </ProfileProvider>
    </div>
  );
}
