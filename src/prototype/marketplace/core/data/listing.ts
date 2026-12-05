/**
 * Shared listing types for the prototype. The catalogue itself lives in flow/catalog.ts.
 */

export type Band = "low" | "mid" | "high";
export const bandOf = (s: number): Band => (s <= 30 ? "low" : s <= 70 ? "mid" : "high");

export type Product = {
  id: string;
  name: string;
  asin: string;
  date: string;
  score: number;
  highInventory: boolean;
  status: "idle" | "production" | "synced";
  hero?: boolean;
};
