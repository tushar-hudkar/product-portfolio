import type { LucideIcon } from "../components/icons";
import { FolderClosed, House, LayoutTemplate, Palette, ShoppingBag, Sparkles, Users } from "../components/icons";

/** Screens that exist in the prototype. Anything else shows a "not part of this prototype" hint. */
export type ScreenId = "home" | "listing" | "product";

export type NavChild = { id: string; label: string; screen?: ScreenId; tag?: string };
export type NavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  screen?: ScreenId;
  external?: boolean;
  children?: NavChild[];
};

/** Mirrors the homepage wireframe: same items, same order, same three groups. */
export const navGroups: NavItem[][] = [
  [
    { id: "home", label: "Home", icon: House, screen: "home" },
    { id: "projects", label: "Projects", icon: FolderClosed },
  ],
  [
    {
      id: "ai-tools",
      label: "AI Tools",
      icon: Sparkles,
      children: [
        { id: "lifestyle", label: "Product Lifestyle Images" },
        { id: "on-model", label: "On Model Studio Shots" },
        { id: "infographics", label: "Infographics" },
        { id: "videos", label: "AI Videos" },
        { id: "a-plus", label: "Amazon A+" },
        { id: "retouching", label: "Image Retouching" },
      ],
    },
    {
      id: "marketplace",
      label: "Marketplace Listing",
      icon: ShoppingBag,
      children: [
        { id: "amazon-listing", label: "Amazon Listing", screen: "listing" },
        { id: "macys", label: "Macy's" },
        { id: "walmart", label: "Walmart" },
      ],
    },
    { id: "design-studio", label: "Design Studio", icon: LayoutTemplate, external: true },
  ],
  [
    { id: "brands", label: "Brands", icon: Palette },
    { id: "team", label: "Manage Team", icon: Users },
  ],
];
