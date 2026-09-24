import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { generateAgnesAssetsForScript } from "./agnes-assets";
import type { ScriptPack } from "./script-pack";
import { brandPaths } from "./brand-profile";

export type StaticCarouselSlide = {
  order: number;
  purpose: string;
  text: string;
  imagePath: string;
  publicPath: string;
};

export type StaticCarouselJob = {
  itemId: string;
  revision: number;
  mode: "static_carousel";
  status: "completed" | "failed";
  generatedAt: string;
  slides: StaticCarouselSlide[];
  error?: string;
};

const productionRoot = () => brandPaths().productionRoot;
const outputRoot = () => path.join(productionRoot(), "carousels");

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char] ?? char);
}

function overlaySvg(text: string, order: number): Buffer {
  const lines = text.match(/.{1,34}(?:\\s|$)/g)?.map((line) => line.trim()).filter(Boolean) ?? [text];
  const rows = lines.slice(0, 5).map((line, index) => `<text x="72" y="${760 + index * 54}" class="copy">${escapeXml(line)}</text>`).join("");
  return Buffer.from(`<svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg"><rect x="48" y="690" width="984" height="310" rx="28" fill="#173f3b" fill-opacity="0.88"/><text x="72" y="744" class="eyebrow">CENA ${order}</text>${rows}<style>.eyebrow{font:700 22px Arial;fill:#b8d8c8;letter-spacing:2px}.copy{font:600 38px Arial;fill:#fff}</style></svg>`);
}

export async function generateStaticCarouselForScript(scriptPath: string): Promise<StaticCarouselJob> {
  const script = JSON.parse(await readFile(scriptPath, "utf8")) as ScriptPack;
  if (script.status !== "approved") throw new Error("Carrossel exige roteiro aprovado.");
  const sourceJob = await generateAgnesAssetsForScript(scriptPath);
  const itemRoot = path.join(outputRoot(), script.id);
  await mkdir(itemRoot, { recursive: true });
  try {
    const slides: StaticCarouselSlide[] = [];
    for (const asset of sourceJob.assets) {
      const source = path.join(productionRoot(), asset.imagePath);
      if (!existsSync(source)) throw new Error(`Imagem Agnes ausente: ${asset.imagePath}`);
      const destination = path.join(itemRoot, `slide-${String(asset.sceneOrder).padStart(2, "2")}.jpg`);
      await sharp(source).resize(1080, 1080, { fit: "cover" }).composite([{ input: overlaySvg(script.scenes.find((scene) => scene.order === asset.sceneOrder)?.text ?? asset.purpose, asset.sceneOrder) }]).jpeg({ quality: 92 }).toFile(destination);
      slides.push({ order: asset.sceneOrder, purpose: asset.purpose, text: script.scenes.find((scene) => scene.order === asset.sceneOrder)?.text ?? "", imagePath: path.relative(productionRoot(), destination).split(path.sep).join("/"), publicPath: `/media/${path.relative(brandPaths().imagesRoot, destination).split(path.sep).join("/")}` });
    }
    const job: StaticCarouselJob = { itemId: script.id, revision: script.revision, mode: "static_carousel", status: "completed", generatedAt: new Date().toISOString(), slides };
    await writeFile(path.join(itemRoot, "manifest.json"), JSON.stringify(job, null, 2) + "\n", "utf8");
    return job;
  } catch (error) {
    const job: StaticCarouselJob = { itemId: script.id, revision: script.revision, mode: "static_carousel", status: "failed", generatedAt: new Date().toISOString(), slides: [], error: error instanceof Error ? error.message : String(error) };
    await writeFile(path.join(itemRoot, "manifest.json"), JSON.stringify(job, null, 2) + "\n", "utf8");
    throw error;
  }
}