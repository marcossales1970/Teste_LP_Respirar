import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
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

/** Variante de estrutura de cenas. Mais de uma por celula evita fadiga de formato na fila. */
export type SceneVariant = {
  id: string;
  beats: SceneBeat[];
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
    presenterDirections: Record<string, string>;
  };
  structures: Record<EditorialFunction, Record<StructureKind, SceneVariant[]>>;
  beatDefaults: Record<string, string>;
  closings: Record<EditorialFunction, { text: string; cta: string }>;
  captions: Record<EditorialFunction, { template: string }>;
  captionQuestions: Record<EditorialFunction, string>;
  paths: {
    contentRoot: string;
    productionRoot: string;
    imagesRoot: string;
    calendarFile: string;
  };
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

const activeBrandFile = () => path.join(process.cwd(), "brands", ".active");

/**
 * Identificador da marca ativa: BRAND_ID quando definido no ambiente, senao a escolha
 * feita no seletor de projeto, senao o primeiro perfil instalado.
 * @returns identificador da marca cujos caminhos e conteudo o pipeline usa
 */
export function activeBrandId(): string {
  const doAmbiente = process.env.BRAND_ID?.trim();
  if (doAmbiente) return doAmbiente;
  try {
    const escolhida = readFileSync(activeBrandFile(), "utf8").trim();
    if (escolhida) return escolhida;
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT") throw erro;
  }
  return listBrands()[0] ?? "metodo3r";
}

/**
 * Troca a marca ativa, gravando a escolha do seletor de projeto.
 * @param brandId marca instalada em brands/
 */
export function setActiveBrand(brandId: string): void {
  if (!listBrands().includes(brandId)) throw new Error(`Marca nao instalada: ${brandId}`);
  writeFileSync(activeBrandFile(), `${brandId}\n`, "utf8");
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

/**
 * Escolhe a variante de estrutura do item. Alterna por dia e slot para que pecas
 * consecutivas nao abram do mesmo jeito.
 * @param type funcao editorial do item
 * @param kind formato de entrega
 * @param item item da fila, com dia e slot
 * @returns a variante escolhida
 */
export function selectSceneVariant(
  type: EditorialFunction,
  kind: StructureKind,
  item: { day?: number; slot?: number },
): SceneVariant {
  const variantes = getBrandCatalog().profile.structures[type][kind];
  if (!variantes?.length) throw new Error(`Sem estrutura de cenas para ${type} no formato ${kind}.`);
  const posicao = ((item.day ?? 1) - 1) * 2 + ((item.slot ?? 1) - 1);

  return variantes[Math.abs(posicao) % variantes.length] as SceneVariant;
}

export type BrandPaths = {
  contentRoot: string;
  productionRoot: string;
  calendar: string;
  imagesRoot: string;
};

/**
 * Resolve os caminhos da marca em caminhos absolutos, na hora da chamada.
 * Resolver por chamada, e nao na importacao, e o que permite um dashboard servir varios clientes.
 * @param brandId marca ativa; por padrao, a definida em BRAND_ID
 * @returns raizes de conteudo, producao, calendario e imagens
 */
export function brandPaths(brandId = activeBrandId()): BrandPaths {
  const { profile } = getBrandCatalog(brandId);
  const absoluto = (...partes: string[]) => path.join(process.cwd(), ...partes);

  return {
    contentRoot: absoluto(profile.paths.contentRoot),
    productionRoot: absoluto(profile.paths.productionRoot),
    imagesRoot: absoluto(profile.paths.imagesRoot),
    calendar: absoluto(profile.paths.contentRoot, profile.paths.calendarFile),
  };
}

/** Lista as marcas instaladas, para o seletor de projeto do dashboard. */
export function listBrands(): string[] {
  const raiz = path.join(process.cwd(), "brands");
  if (!existsSync(raiz)) return [];
  return readdirSync(raiz, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => entrada.name)
    .sort();
}

/**
 * Lista os projetos instalados com o nome de exibicao, para o seletor do dashboard.
 * Le o perfil de cada pasta sem passar pelo cache, que guarda apenas a marca ativa.
 * @returns pares de identificador e nome, em ordem alfabetica
 */
export function listBrandProjects(): Array<{ id: string; name: string }> {
  return listBrands().map((id) => {
    try {
      const perfil = JSON.parse(readFileSync(path.join(process.cwd(), "brands", id, "profile.json"), "utf8")) as { name?: string };
      return { id, name: perfil.name ?? id };
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code !== "ENOENT") throw erro;
      return { id, name: id };
    }
  });
}
