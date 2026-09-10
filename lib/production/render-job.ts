import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { HeyGenRenderPreflight } from "../heygen";
import type { ScriptPack } from "./script-pack";

export type RenderJob = {
  itemId: string;
  revision: number;
  scriptPath: string;
  heygenVideoId: string;
  status: "submitted" | "processing" | "completed" | "failed";
  submittedAt: string;
  idempotencyKey: string;
  costGate: "paid_render_after_preflight";
};

export type RenderPreflightJob = HeyGenRenderPreflight & {
  itemId: string;
  revision: number;
  scriptPath: string;
  status: "passed" | "blocked";
};

const outputRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao", "renders");
const preflightRoot = path.join(outputRoot, "preflight");

export function renderIdempotencyKey(script: Pick<ScriptPack, "id" | "revision" | "avatarId">): string {
  return [script.id, `rev-${script.revision}`, script.avatarId ?? "default-avatar"].join(":");
}


export function validateRenderCostContract(job: RenderJob): string[] {
  const errors: string[] = [];
  const keyPrefix = `${job.itemId}:rev-${job.revision}:`;
  if (!job.idempotencyKey.startsWith(keyPrefix) || job.idempotencyKey.length === keyPrefix.length) {
    errors.push(`${job.itemId}: idempotencyKey must include item, revision, and avatar.`);
  }
  if (job.costGate !== "paid_render_after_preflight") {
    errors.push(`${job.itemId}: costGate must be paid_render_after_preflight.`);
  }
  return errors;
}

export async function writeRenderJob(script: ScriptPack, heygenVideoId: string, idempotencyKey = renderIdempotencyKey(script)): Promise<string> {
  const job: RenderJob = {
    itemId: script.id,
    revision: script.revision,
    scriptPath: `producao/roteiros/${script.id}.json`,
    heygenVideoId,
    status: "submitted",
    submittedAt: new Date().toISOString(),
    idempotencyKey,
    costGate: "paid_render_after_preflight",
  };
  await mkdir(outputRoot, { recursive: true });
  const destination = path.join(outputRoot, `${script.id}.json`);
  await writeFile(destination, JSON.stringify(job, null, 2) + "\n", "utf8");
  return destination;
}

export async function writeRenderPreflight(script: ScriptPack, preflight: HeyGenRenderPreflight): Promise<string> {
  const job: RenderPreflightJob = {
    ...preflight,
    itemId: script.id,
    revision: script.revision,
    scriptPath: `producao/roteiros/${script.id}.json`,
    status: preflight.ok ? "passed" : "blocked",
  };
  await mkdir(preflightRoot, { recursive: true });
  const destination = path.join(preflightRoot, `${script.id}.json`);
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

export async function readRenderPreflight(itemId: string): Promise<RenderPreflightJob | null> {
  const filePath = path.join(preflightRoot, `${itemId}.json`);
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as RenderPreflightJob;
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