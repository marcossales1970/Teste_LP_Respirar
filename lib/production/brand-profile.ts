import { readFileSync } from "node:fs";
import path from "node:path";
import type { EditorialFunction } from "./target-catalog";

/** Formato de entrega: quem aparece na peca e o que ela pode gerar. */
export type StructureKind = "presenter" | "faceless";

/** Papel de uma cena. Cada purpose usado por uma estrutura precisa de brief visual. */
export type ScenePurpose =
  | "apresentacao" | "gancho" | "identificacao" | "desenvolvimento"
  | "contexto" | "autoridade" | "observacao" | "caminho" | "fechamento";

export type SceneBeat = {
  purpose: ScenePurpose;
  source: "intro" | "pauta" | "copy";
};

export type BrandProfile = {
  id: string;
  name: string;
  campaign: string;
  presenter: {
    name: string;
    credentials: string;
    introduction: string;
    introductionOnlyInKinds: string[];
  };
  avatar: { activeId: string; suspendedIds: string[] };
  voice: { provider: string; envVar: string; policy: string; consentRecordedAt: string | null };
  tone: { voice: string; deliveryNotes: string[] };
  claims: {
    blockers: Array<{ code: string; pattern: string; message: string }>;
    anchors: string[];
  };
  visual: {
    promptPrefix: string;
    palette: string;
    globalRules: string[];
    avoid: string[];
    sceneBriefs: Record<string, string>;
  };
  structures: Record<EditorialFunction, Record<StructureKind, SceneBeat[]>>;
  beatDefaults: Record<string, string>;
  closings: Record<EditorialFunction, { text: string; cta: string }>;
  captions: Record<EditorialFunction, { template: string }>;
  metrics: Record<EditorialFunction, string[]>;
  effortMetrics: string[];
  guards: {
    facelessKinds: string[];
    presenterKinds: string[];
    warnWhenTypesOnFaceless: EditorialFunction[];
  };
};

export type TargetCatalog = {
  brandId: string;
  themes: Array<{ slug: string; gatilhos: Record<EditorialFunction, string> }>;
  fechamentos: Record<EditorialFunction, string>;
};

export type BrandCatalog = { profile: BrandProfile; targets: TargetCatalog };

let cache: BrandCatalog | null = null;

/** Identificador da marca ativa. Um segundo profissional entra por aqui, sem tocar em codigo. */
export function activeBrandId(): string {
  return process.env.BRAND_ID?.trim() || "metodo3r";
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

/** Carrega o perfil e o catalogo de alvos da marca ativa. */
export function getBrandCatalog(brandId = activeBrandId()): BrandCatalog {
  if (cache && cache.profile.id === brandId) return cache;
  const root = path.join(process.cwd(), "brands", brandId);
  cache = {
    profile: readJson<BrandProfile>(path.join(root, "profile.json")),
    targets: readJson<TargetCatalog>(path.join(root, "targets.json")),
  };
  return cache;
}

/** Deriva o formato de entrega a partir do modo de producao do item. */
export function structureKindFor(productionMode: string | undefined): StructureKind {
  return getBrandCatalog().profile.guards.presenterKinds.includes(productionMode ?? "")
    ? "presenter"
    : "faceless";
}
