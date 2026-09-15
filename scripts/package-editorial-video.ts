import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { updateEditorialStatus } from "../lib/production/editorial-queue";
import { assertRenderArtifact } from "../lib/production/render-artifact";
import { readRenderJob } from "../lib/production/render-job";
import type { ScriptPack } from "../lib/production/script-pack";
import type { PublicationManifest } from "../lib/production/publication-contract";

const productionRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao");
const scriptRoot = path.join(productionRoot, "roteiros");
const approvedRoot = path.join(productionRoot, "aprovados");
const projectRoot = path.dirname(productionRoot);
const onlyIndex = process.argv.indexOf("--only");
const noteIndex = process.argv.indexOf("--qa-note");
const itemId = onlyIndex >= 0 ? process.argv[onlyIndex + 1] : undefined;
const qaNote = noteIndex >= 0 ? process.argv[noteIndex + 1]?.trim() : undefined;
if (!itemId) throw new Error("Use --only <itemId>.");
if (!qaNote) throw new Error("Use --qa-note <nota da revisao humana> depois de assistir ao video completo.");

const script = JSON.parse(readFileSync(path.join(scriptRoot, `${itemId}.json`), "utf8")) as ScriptPack;
const job = await readRenderJob(itemId);
if (!job?.artifact || job.status !== "completed") throw new Error(`${itemId}: render completo nao encontrado.`);
assertRenderArtifact(script, job.artifact);
function resolveArtifactPath(relativePath: string): string {
  const root = relativePath.startsWith("producao/") ? projectRoot : productionRoot;
  return path.join(root, relativePath);
}

const videoSource = resolveArtifactPath(job.artifact.localPath);
const thumbnailSource = job.artifact.thumbnailPath ? resolveArtifactPath(job.artifact.thumbnailPath) : "";
if (!existsSync(videoSource) || !thumbnailSource || !existsSync(thumbnailSource)) throw new Error(`${itemId}: video e thumbnail completos sao obrigatorios.`);

const itemRoot = path.join(approvedRoot, itemId);
await mkdir(itemRoot, { recursive: true });
const videoName = `${itemId}.mp4`;
const imageName = `${itemId}.jpg`;
await copyFile(videoSource, path.join(itemRoot, videoName));
await copyFile(thumbnailSource, path.join(itemRoot, imageName));
const manifest: PublicationManifest = {
  version: 1,
  project: "piloto-metodo3r",
  brand: "Metodo 3R",
  presenter: "Cassia Saito",
  language: "pt-BR",
  generatedAt: new Date().toISOString(),
  humanGate: "required_before_publish",
  items: [{
    id: itemId,
    type: script.type,
    title: script.target,
    status: "approved_for_packaging",
    selectedImage: `aprovados/${itemId}/${imageName}`,
    alternateImages: [],
    video: `aprovados/${itemId}/${videoName}`,
    qaNotes: [qaNote],
    avatarId: job.avatarId,
    heygenVideoId: job.heygenVideoId,
    durationSeconds: job.artifact.durationSeconds,
  }],
};
await writeFile(path.join(approvedRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
await updateEditorialStatus(itemId, "packaged");
console.log(`packaged ${itemId}`);