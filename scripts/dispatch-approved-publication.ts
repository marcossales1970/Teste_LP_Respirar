import { dispatchApprovedPublication, type PublicationPlatform } from "../lib/production/publication-dispatch";
import { updateEditorialStatus } from "../lib/production/editorial-queue";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const itemId = argValue("--only");
const scheduledAt = argValue("--scheduled-at");
const timezone = argValue("--timezone") ?? "America/Sao_Paulo";
const platforms = (argValue("--platforms") ?? "instagram").split(",").map((platform) => platform.trim()).filter(Boolean) as PublicationPlatform[];
const caption = argValue("--caption") ?? "";

if (!itemId) throw new Error("Use --only <itemId>.");
if (!scheduledAt) throw new Error("Use --scheduled-at <ISO datetime>.");

const receipt = await dispatchApprovedPublication({ itemId, platforms, scheduledAt, timezone, caption });
if (receipt.status !== "failed") await updateEditorialStatus(itemId, "scheduled");

console.log(`${receipt.status} publication dispatch: ${receipt.itemId} -> ${receipt.provider}`);
