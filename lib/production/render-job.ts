import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ScriptPack } from "./script-pack";

export type RenderJob = {
  itemId: string;
  revision: number;
  scriptPath: string;
  heygenVideoId: string;
  status: "submitted" | "processing" | "completed" | "failed";
  submittedAt: string;
};

const outputRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao", "renders");

export async function writeRenderJob(script: ScriptPack, heygenVideoId: string): Promise<string> {
  const job: RenderJob = {
    itemId: script.id,
    revision: script.revision,
    scriptPath: `producao/roteiros/${script.id}.json`,
    heygenVideoId,
    status: "submitted",
    submittedAt: new Date().toISOString(),
  };
  await mkdir(outputRoot, { recursive: true });
  const destination = path.join(outputRoot, `${script.id}.json`);
  await writeFile(destination, JSON.stringify(job, null, 2) + "\n", "utf8");
  return destination;
}

export async function readRenderJob(itemId: string): Promise<RenderJob | null> {
  const filePath = path.join(outputRoot, `${itemId}.json`);
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as RenderJob;
  } catch {
    return null;
  }
}

export async function updateRenderJobStatus(itemId: string, status: RenderJob["status"]): Promise<RenderJob | null> {
  const job = await readRenderJob(itemId);
  if (!job) return null;
  const updatedJob = { ...job, status };
  await writeFile(path.join(outputRoot, `${itemId}.json`), JSON.stringify(updatedJob, null, 2) + "\n", "utf8");
  return updatedJob;
}
