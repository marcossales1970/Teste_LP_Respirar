import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateAgnesImage } from "../agnes";
import type { ScriptPack } from "./script-pack";

export type AgnesConfig = {
  apiKey?: string;
  apiUrl: string;
  model: string;
};

export type AgnesAsset = {
  sceneOrder: number;
  purpose: string;
  prompt: string;
  imagePath: string;
  publicPath: string;
  model: string;
  aspectRatio: "16:9";
};

export type AgnesAssetJob = {
  itemId: string;
  revision: number;
  scriptPath: string;
  status: "completed" | "failed";
  generatedAt: string;
  assets: AgnesAsset[];
  error?: string;
};

const productionRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao");
const outputRoot = path.join(productionRoot, "assets");
const imagesRoot = path.join(process.cwd(), "public", "images", "metodo3r-production");

function referenceForScene(scriptId: string, order: number): string | undefined {
  if (order <= 2) return undefined;
  const referenceOrder = order % 2 === 0 ? 2 : 1;
  const referenceName = `scene-${String(referenceOrder).padStart(2, "0")}-referencia-aprovada.png`;
  const approvedReference = path.join(productionRoot, "referencias-aprovadas", scriptId, referenceName);
  if (existsSync(approvedReference)) return approvedReference;
  return path.join(imagesRoot, scriptId, `scene-${String(referenceOrder).padStart(2, "0")}.png`);
}

function sceneVisualBrief(scene: ScriptPack["scenes"][number]): string {
  const briefs: Record<string, string> = {
    apresentacao: "a calm Brazilian health and movement professional in a medium portrait, present and approachable, hands relaxed away from face",
    identificacao: "an adult person pausing naturally and noticing their breathing, neutral face, hands relaxed away from mouth and nose",
    contexto: "a person newly arriving to a wellness profile, looking at a phone or notebook with quiet curiosity, not performing a breathing technique",
    observacao: "a close but natural observation moment: one hand resting on upper chest or abdomen, noticing rhythm without changing it",
    fechamento: "a calm reflective portrait with open negative space, person grounded and relaxed, suggesting context and perspective",
  };

  return briefs[scene.purpose] ?? scene.direction;
}

export function getAgnesConfig(): AgnesConfig {
  return {
    apiKey: process.env.AGNES_API_KEY?.trim(),
    apiUrl: process.env.AGNES_API_URL?.trim() || "https://apihub.agnes-ai.com",
    model: process.env.AGNES_IMAGE_MODEL?.trim() || "agnes-image-2.1-flash",
  };
}

export function missingAgnesConfig(config = getAgnesConfig()): string[] {
  return config.apiKey ? [] : ["AGNES_API_KEY"];
}

export function buildSceneVisualPrompt(script: ScriptPack, scene: ScriptPack["scenes"][number]): string {
  return [
    `Editorial documentary health photograph for Metodo 3R, scene purpose: ${scene.purpose}.`,
    `Show ${sceneVisualBrief(scene)}.`,
    `Scene direction for tone only: ${scene.direction}`,
    "Do not render any spoken words, captions, titles, labels, letters, UI, signage, or readable marks inside the image.",
    "Do not show hands covering the mouth or nose. Do not show a breathing exercise, therapy session, diagnosis, or technique demonstration.",
    "Natural light, contemporary wellness, humanized science, muted sage green and warm neutral palette.",
    "Horizontal 16:9 composition for HeyGen/reel source, with safe negative space for later overlays.",
    "Avoid: text, letters, logos, watermark, anatomy diagrams, hospital drama, spiritual symbols, exaggerated distress, clinical claims.",
    `Target: ${script.target}. Video type: ${script.type}.`,
  ].join(" ");
}

export async function generateAgnesAssetsForScript(scriptPath: string): Promise<AgnesAssetJob> {
  const script = JSON.parse(await readFile(scriptPath, "utf8")) as ScriptPack;
  if (script.status !== "approved") {
    throw new Error("Agnes exige roteiro aprovado antes de gerar assets.");
  }

  await mkdir(imagesRoot, { recursive: true });
  const assets: AgnesAsset[] = [];

  try {
    for (const scene of script.scenes) {
      const prompt = buildSceneVisualPrompt(script, scene);
      const image = await generateAgnesImage({
        prompt,
        aspectRatio: "16:9",
        outputName: `${script.id}/scene-${String(scene.order).padStart(2, "0")}`,
        outputDirectory: imagesRoot,
        referenceImage: referenceForScene(script.id, scene.order),
        overwrite: true,
      });

      assets.push({
        sceneOrder: scene.order,
        purpose: scene.purpose,
        prompt,
        imagePath: path.relative(productionRoot, image.absolutePath).split(path.sep).join("/"),
        publicPath: image.publicPath,
        model: image.model,
        aspectRatio: "16:9",
      });
    }

    const job: AgnesAssetJob = {
      itemId: script.id,
      revision: script.revision,
      scriptPath: `producao/roteiros/${script.id}.json`,
      status: "completed",
      generatedAt: new Date().toISOString(),
      assets,
    };
    await writeAgnesAssetJob(job);
    return job;
  } catch (error) {
    const job: AgnesAssetJob = {
      itemId: script.id,
      revision: script.revision,
      scriptPath: `producao/roteiros/${script.id}.json`,
      status: "failed",
      generatedAt: new Date().toISOString(),
      assets,
      error: error instanceof Error ? error.message : String(error),
    };
    await writeAgnesAssetJob(job);
    throw error;
  }
}

export async function readAgnesAssetJob(itemId: string): Promise<AgnesAssetJob | null> {
  try {
    return JSON.parse(await readFile(path.join(outputRoot, `${itemId}.json`), "utf8")) as AgnesAssetJob;
  } catch {
    return null;
  }
}

async function writeAgnesAssetJob(job: AgnesAssetJob): Promise<string> {
  await mkdir(outputRoot, { recursive: true });
  const destination = path.join(outputRoot, `${job.itemId}.json`);
  await writeFile(destination, JSON.stringify(job, null, 2) + "\n", "utf8");
  return destination;
}
