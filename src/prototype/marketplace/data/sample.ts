/**
 * Sample data for the prototype. No backend — everything here is illustrative.
 * The seller is a returning user with a connected Amazon catalogue.
 */

export const user = { name: "Aarav Mehta", firstName: "Aarav", email: "aarav@aurellehome.com" };
export const workspace = { brand: "Esenes Dumpling", plan: "Growth" };

/** Gaps shown on the homepage once the catalogue is imported (counts out of 73). */
export const catalogueGaps = [
  { label: "No lifestyle images", count: 52 },
  { label: "Missing A+ content", count: 47 },
  { label: "Fewer than 3 infographics", count: 41 },
];

export type ProjectStatus = "processing" | "review" | "protouch" | "published";

export const projects: {
  id: string;
  name: string;
  type: string;
  products: number;
  status: ProjectStatus;
  progress?: number;
  updated: string;
}[] = [
  { id: "p1", name: "Weekender duffles", type: "Lifestyle Images", products: 6, status: "processing", progress: 68, updated: "Just now" },
  { id: "p2", name: "Laptop messenger bags", type: "Amazon A+", products: 4, status: "review", updated: "2h ago" },
  { id: "p3", name: "Crossbody summer edit", type: "Lifestyle Images", products: 12, status: "protouch", updated: "Yesterday" },
  { id: "p4", name: "Travel accessories", type: "Infographics", products: 9, status: "published", updated: "3 days ago" },
  { id: "p5", name: "Backpacks retouch", type: "Image Retouching", products: 15, status: "published", updated: "Last week" },
];

export type ToolId = "lifestyle" | "on-model" | "infographics" | "videos" | "a-plus" | "retouching";

export const tools: { id: ToolId; name: string; description: string; credits: number }[] = [
  { id: "lifestyle", name: "Product Lifestyle Images", description: "Place products in real-life scenes", credits: 2 },
  { id: "on-model", name: "On Model Studio Shots", description: "Show apparel on diverse models", credits: 3 },
  { id: "infographics", name: "Infographics", description: "Turn features into clear visuals", credits: 2 },
  { id: "videos", name: "AI Videos", description: "Short product videos from photos", credits: 6 },
  { id: "a-plus", name: "Amazon A+", description: "Basic and premium A+ modules", credits: 4 },
  { id: "retouching", name: "Image Retouching", description: "Clean, compliant white backgrounds", credits: 1 },
];
