import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { brandPaths } from "./brand-profile";

export type AssetReview = {
  itemId: string;
  reviewer: string;
  reviewedAt: string;
  checks: {
    allScenesReviewed: boolean;
    noTextArtifacts: boolean;
    visualContinuity: boolean;
    scriptAlignment: boolean;
    claimsSafe: boolean;
  };
  notes: string;
  status: "approved" | "changes_requested";
};

const reviewRoot = () => path.join(brandPaths().productionRoot, "reviews");

export async function readAssetReview(itemId: string): Promise<AssetReview | null> {
  try { return JSON.parse(await readFile(path.join(reviewRoot(), `${itemId}.json`), "utf8")) as AssetReview; } catch { return null; }
}

export async function writeAssetReview(review: AssetReview): Promise<string> {
  await mkdir(reviewRoot(), { recursive: true });
  const destination = path.join(reviewRoot(), `${review.itemId}.json`);
  await writeFile(destination, JSON.stringify(review, null, 2) + "\n", "utf8");
  return destination;
}

export function isAssetReviewComplete(review: AssetReview | null): boolean {
  return Boolean(review?.status === "approved" && review.reviewer.trim() && Object.values(review.checks).every(Boolean));
}