import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getProductionTarget, selectRotatedAvatar, type EditorialFunction } from "./target-catalog";
import { recommendedProductionModeForType } from "./production-mode-strategy";
import { activeBrandId } from "./brand-profile";
import { brandPaths } from "./brand-profile";

export type ProductionMode = "avatar" | "agnes_video" | "agnes_animation" | "static_carousel";
export type ProductionModeSource = "auto" | "manual";

export type CalendarItem = {
  id: string;
  day: number;
  slot: number;
  phase: string;
  target: string;
  type: EditorialFunction;
  publico: string;
  pauta: string;
  objetivo: string;
  cta: string;
  cta_policy: string;
  source_base_files: string[];
  restricoes: string[];
  status: string;
  priority: string;
  gancho_sugerido?: string;
  cta_curto?: string;
  nota_revisao?: string;
  motivo_bloqueio?: string;
  status_history?: Array<{ status: string; at: string }>;
  production_mode?: ProductionMode;
  production_mode_source?: ProductionModeSource;
  production_mode_locked?: boolean;
};

export type ContextPack = {
  id: string;
  generatedAt: string;
  brandId: string;
  production_mode: ProductionMode;
  day: number;
  slot: number;
  target: string;
  type: CalendarItem["type"];
  phase: string;
  publico: string;
  pauta: string;
  ganchoSugerido?: string;
  ctaCurto?: string;
  notaRevisao?: string;
  tese: string;
  cta: string;
  ctaPolicy: string;
  gatilho: string;
  fecho: string;
  canalTecnico: "CONFIG_REQUIRED";
  avatarId: string;
  fatosAutorizados: Array<{ source: string; excerpt: string }>;
  proibido: string[];
  fontesRecuperadas: string[];
  nextGate: "dashboard_script_generation";
  approval?: {
    status: "approved";
    approvedAt: string;
    approvedBy: "human";
  };
};

const contentRoot = () => brandPaths().contentRoot;
const outputRoot = () => path.join(brandPaths().productionRoot, "context-packs");

export function readBaseExcerpt(fileName: string, maxLines = 6): string {
  const filePath = path.join(contentRoot(), fileName);
  if (!existsSync(filePath)) return "MATERIAL_INSUFICIENTE: arquivo nao encontrado.";

  return readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .slice(0, maxLines)
    .join(" ");
}

export function buildContextPack(item: CalendarItem, itemIndex = 0): ContextPack {
  const target = getProductionTarget(item.target);

  return {
    id: item.id,
    generatedAt: new Date().toISOString(),
    brandId: activeBrandId(),
    production_mode: item.production_mode ?? recommendedProductionModeForType(item.type).mode,
    day: item.day,
    slot: item.slot,
    target: item.target,
    type: item.type,
    phase: item.phase,
    publico: item.publico,
    pauta: item.pauta,
    ganchoSugerido: item.gancho_sugerido,
    ctaCurto: item.cta_curto,
    notaRevisao: item.nota_revisao,
    tese: item.objetivo,
    cta: item.cta,
    ctaPolicy: item.cta_policy,
    gatilho: target?.gatilho ?? item.objetivo,
    fecho: target?.fecho ?? item.cta,
    canalTecnico: target?.canal ?? "CONFIG_REQUIRED",
    avatarId: selectRotatedAvatar(itemIndex),
    fatosAutorizados: item.source_base_files.map((source) => ({
      source,
      excerpt: readBaseExcerpt(source),
    })),
    proibido: item.restricoes,
    fontesRecuperadas: item.source_base_files,
    nextGate: "dashboard_script_generation",
  };
}

export async function writeContextPack(item: CalendarItem, itemIndex = 0): Promise<string> {
  const pack = buildContextPack(item, itemIndex);
  await mkdir(outputRoot(), { recursive: true });

  const destination = path.join(outputRoot(), `${item.id}.json`);
  await writeFile(destination, JSON.stringify(pack, null, 2) + "\n", "utf8");
  return destination;
}

export async function approveContextPack(filePath: string): Promise<ContextPack> {
  const pack = JSON.parse(readFileSync(filePath, "utf8")) as ContextPack;
  const approvedPack: ContextPack = {
    ...pack,
    approval: {
      status: "approved",
      approvedAt: new Date().toISOString(),
      approvedBy: "human",
    },
  };

  await writeFile(filePath, JSON.stringify(approvedPack, null, 2) + "\n", "utf8");
  return approvedPack;
}

