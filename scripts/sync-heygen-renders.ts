import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { getHeyGenConfig, getHeyGenVideoStatus } from "../lib/heygen";
import { downloadRemoteAsset, normalizeHeyGenStatus } from "../lib/production/heygen-render-sync";
import { updateEditorialStatus } from "../lib/production/editorial-queue";
import { isActiveAvatarId } from "../lib/production/target-catalog";
import { assertRenderArtifact, type RenderArtifact } from "../lib/production/render-artifact";
import { readRenderJob, updateRenderJob } from "../lib/production/render-job";
import type { ScriptPack } from "../lib/production/script-pack";

const execFileAsync = promisify(execFile);
function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      const index = line.indexOf("=");
      if (!line || line.startsWith("#") || index < 1) continue;
      const name = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
      if (!process.env[name]) process.env[name] = value;
    }
  }
}

loadEnv();
const scriptRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao/roteiros");
const productionRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao");
const mediaRoot = path.join(productionRoot, "renders", "media");

function parseArgs() {
  const onlyIndex = process.argv.indexOf("--only");
  return { only: onlyIndex >= 0 ? process.argv[onlyIndex + 1] : undefined };
}

function readScript(itemId: string): ScriptPack {
  return JSON.parse(readFileSync(path.join(scriptRoot, `${itemId}.json`), "utf8")) as ScriptPack;
}

async function probeVideo(filePath: string) {
  const binary = process.env.FFPROBE_BIN ?? "ffprobe";
  const { stdout } = await execFileAsync(binary, ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", filePath]);
  const data = JSON.parse(stdout) as { format?: { duration?: string }; streams?: Array<{ codec_type?: string; width?: number; height?: number }> };
  const stream = data.streams?.find((entry) => entry.codec_type === "video");
  return { durationSeconds: Number(data.format?.duration ?? 0), width: stream?.width ?? 0, height: stream?.height ?? 0 };
}

const { only } = parseArgs();
const itemIds = only ? [only] : ["launch-d01-v01", "launch-d01-v02", "launch-d02-v01"];
const config = getHeyGenConfig();

for (const itemId of itemIds) {
  const script = readScript(itemId);
  const job = await readRenderJob(itemId);
  if (!job) {
    console.log(`skip ${itemId}: no HeyGen render job`);
    continue;
  }

  if (!isActiveAvatarId(job.avatarId)) {
    await updateRenderJob(itemId, { status: "failed", failureReason: "Avatar suspenso; job nao sera sincronizado." });
    await updateEditorialStatus(itemId, "blocked");
    console.log(`blocked ${itemId}: suspended avatar`);
    continue;
  }

  const status = normalizeHeyGenStatus(await getHeyGenVideoStatus(job.heygenVideoId, config));
  if (status.state === "failed") {
    await updateRenderJob(itemId, { status: "failed", failureReason: status.reason });
    await updateEditorialStatus(itemId, "blocked");
    console.log(`failed ${itemId}: ${status.reason}`);
    continue;
  }
  if (status.state === "processing") {
    await updateRenderJob(itemId, { status: "processing" });
    await updateEditorialStatus(itemId, "render_processing");
    console.log(`processing ${itemId}`);
    continue;
  }
  if (!status.videoUrl) {
    await updateRenderJob(itemId, { status: "failed", failureReason: "HeyGen completed without video_url." });
    await updateEditorialStatus(itemId, "blocked");
    console.log(`blocked ${itemId}: completed without video_url`);
    continue;
  }

  await mkdir(mediaRoot, { recursive: true });
  const videoFile = path.join(mediaRoot, `${itemId}.mp4`);
  await downloadRemoteAsset(status.videoUrl, videoFile);
  const metadata = await probeVideo(videoFile);
  const artifact: RenderArtifact = {
    sourceVideoId: job.heygenVideoId,
    localPath: `producao/renders/media/${itemId}.mp4`,
    ...metadata,
    downloadedAt: new Date().toISOString(),
  };
  try {
    assertRenderArtifact(script, artifact);
  } catch (error) {
    await updateRenderJob(itemId, { status: "failed", failureReason: error instanceof Error ? error.message : String(error) });
    await updateEditorialStatus(itemId, "blocked");
    console.log(`blocked ${itemId}: invalid media artifact`);
    continue;
  }

  let thumbnailPath: string | undefined;
  if (status.thumbnailUrl) {
    thumbnailPath = `producao/renders/media/${itemId}.jpg`;
    await downloadRemoteAsset(status.thumbnailUrl, path.join(productionRoot, 'renders', 'media', itemId + '.jpg'));
  }
  await updateRenderJob(itemId, {
    status: "completed",
    completedAt: new Date().toISOString(),
    avatarId: script.avatarId ?? job.avatarId,
    artifact: { ...artifact, ...(thumbnailPath ? { thumbnailPath } : {}) } as RenderArtifact,
    failureReason: undefined,
  });
  await updateEditorialStatus(itemId, "render_completed");
  console.log(`completed ${itemId}: ${artifact.durationSeconds}s`);
}
