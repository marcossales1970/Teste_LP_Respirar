import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { assertPublicationManifest, type PublicationManifest } from "../lib/production/publication-contract";

const productionRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao");
const manifestPath = path.join(productionRoot, "aprovados", "manifest.json");

function resolveProductionPath(relativePath: string): string {
  return path.resolve(productionRoot, relativePath);
}

function assertPackagedFileExists(itemId: string, label: string, relativePath: string | null): void {
  if (!relativePath) return;

  const absolutePath = resolveProductionPath(relativePath);
  if (!existsSync(absolutePath)) {
    throw new Error(`${itemId}: ${label} not found: ${path.relative(process.cwd(), absolutePath)}`);
  }
}

if (!existsSync(manifestPath)) {
  throw new Error(`Publication manifest not found: ${path.relative(process.cwd(), manifestPath)}`);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PublicationManifest;
assertPublicationManifest(manifest);

for (const item of manifest.items) {
  assertPackagedFileExists(item.id, "selectedImage", item.selectedImage);
  assertPackagedFileExists(item.id, "video", item.video);
  item.alternateImages.forEach((image, index) => assertPackagedFileExists(item.id, `alternateImages[${index}]`, image));
}

console.log(`ok publication contract: ${manifest.items.length} item(s)`);
