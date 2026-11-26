/**
 * Why Amazon rejects a listing, and how the seller fixes it.
 *
 * Dresma checks everything its AI writes against Amazon's listing rules before review, so its own copy never
 * breaks them. Rejections come from what the AI can't know: a claim in the seller's original copy (kept as their
 * fact), a fact only the seller has, or a rule Amazon added recently.
 */

export type IssueKind = "claim" | "title" | "detail";

export type Issue = {
  id: string;
  kind: IssueKind;
  /** Where it is on the listing, in the seller's words. */
  where: string;
  /** The problem in one line. */
  problem: string;
  /** Amazon's rule in plain words, and where the problem came from. */
  why: string;
  /** The words Amazon flagged. */
  phrase?: string;
  /** For claims: the first bullet point with the claim removed. */
  reworded?: string;
  /** For details: the field and an example value. */
  field?: string;
  hint?: string;
  /** Set when a rejection would cost the seller more than a delay: Dresma flags it before publishing. */
  risk?: string;
};

/** How the seller fixed an issue. */
export type Resolution = { how: "reword" | "proof" | "accept" | "edit" | "value"; value?: string };
export type Resolutions = Record<string, Resolution>;

/** The seller's own first bullet point for the T-shirt, which the AI kept because it's their product fact. */
export const CLAIM_BULLET = "Anti-bacterial fabric: soft cotton jersey that stays fresh all day.";

export const rejections: Record<string, Issue[]> = {
  p5: [
    {
      id: "claim",
      kind: "claim",
      where: "Bullet point 1",
      phrase: "Anti-bacterial",
      problem: "“Anti-bacterial” needs a lab test report",
      why: "Amazon only allows clothing to claim it kills or stops germs with proof from a lab. The claim came from your original listing, so Dresma kept it.",
      reworded: "Fabric that feels good: soft cotton jersey, breathable and gentle on skin.",
      risk: "Amazon treats “anti-bacterial” as a health claim that needs a lab test report. Repeated ones can affect your seller account, not just this listing.",
    },
  ],
  p6: [
    {
      id: "title",
      kind: "title",
      where: "Product title",
      phrase: "Best Seller",
      problem: "“Best Seller” isn’t allowed in titles",
      why: "Amazon recently stopped allowing promotional words such as “best seller” or “sale” in titles. They were in your original title.",
    },
  ],
  p24: [
    {
      id: "fabric",
      kind: "detail",
      where: "Product details",
      field: "Fabric composition",
      problem: "Fabric composition is missing",
      why: "Amazon now needs the fibre make-up for dresses. Only you know this, so Dresma doesn’t guess it.",
      hint: "e.g. 95% polyester, 5% elastane",
    },
  ],
};

export const issuesFor = (id: string) => rejections[id] ?? [];

/**
 * Only costly problems are flagged before publishing; everything else is left to Amazon's review,
 * so the seller isn't asked to check things that would only cause a short delay.
 */
export const riskyOpen = (id: string, res: Resolutions = {}) => issuesFor(id).filter((i) => i.risk && !res[i.id]);

/** The title with the seller's original promotional words, until they're fixed. */
export function titleWithIssues(id: string, title: string, res: Resolutions = {}) {
  const issue = issuesFor(id).find((i) => i.kind === "title");
  if (!issue) return title;
  const r = res[issue.id];
  if (r?.how === "edit" && r.value) return r.value;
  if (r?.how === "accept") return title;
  return `${title} – ${issue.phrase}`;
}

/** The bullet points with the seller's original claim, until it's reworded. */
export function bulletsWithIssues(id: string, bullets: string[], res: Resolutions = {}) {
  const issue = issuesFor(id).find((i) => i.kind === "claim");
  if (!issue) return bullets;
  const r = res[issue.id];
  const first = r?.how === "reword" ? issue.reworded! : CLAIM_BULLET;
  return [first, ...bullets.slice(1)];
}

/** Words Amazon doesn't allow in titles; used to check the seller's own edit. */
export const bannedTitleWords = ["best seller", "bestseller", "sale", "free shipping", "hot deal", "!"];

/** "95% polyester, 5% elastane" → null if valid, else what's wrong. */
export function checkComposition(text: string): string | null {
  const parts = [...text.matchAll(/(\d{1,3})\s*%\s*([a-z][a-z\s-]*)/gi)];
  if (!text.trim()) return "Add the fabric composition.";
  if (!parts.length) return "Give each fibre a percentage, e.g. 95% polyester, 5% elastane.";
  const total = parts.reduce((a, m) => a + Number(m[1]), 0);
  if (total !== 100) return `These add up to ${total}%. They need to make 100%.`;
  return null;
}
