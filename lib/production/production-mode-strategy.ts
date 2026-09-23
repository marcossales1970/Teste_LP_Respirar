import type { CalendarItem, ProductionMode } from "./context-pack";
import { structureKindFor } from "./brand-profile";

type StrategyItem = {
  mode: ProductionMode;
  shortLabel: string;
  queueHint: string;
  rationale: string;
};

const strategyByType: Record<CalendarItem["type"], StrategyItem> = {
  alc: {
    mode: "agnes_video",
    shortLabel: "Agnes para atencao",
    queueHint: "Padrao ALC: Video Agnes para capturar atencao; use Cassia quando a pauta pedir presenca humana.",
    rationale: "Alcance precisa interromper o scroll com visual, ritmo e curiosidade antes de pedir confianca.",
  },
  aut: {
    mode: "avatar",
    shortLabel: "Cassia para autoridade",
    queueHint: "Padrao AUT: Avatar Cassia para criar confianca; Agnes entra como apoio visual ou diagrama.",
    rationale: "Autoridade depende de rosto, voz, clareza e consistencia da especialista.",
  },
  pro: {
    mode: "avatar",
    shortLabel: "Cassia para conversao",
    queueHint: "Padrao PRO: Avatar Cassia para CTA e lead; Agnes entra apenas como reforco visual.",
    rationale: "Promocional converte melhor quando a oferta vem com confianca, direcao e baixa friccao.",
  },
};

export function recommendedProductionModeForType(type: CalendarItem["type"]): StrategyItem {
  return strategyByType[type];
}

/**
 * Se o modo entrega formato sem apresentadora.
 *
 * E a mesma regra que o portao de modo usa para recusar o HeyGen: quem e sem apresentador
 * nao passa por render de avatar.
 * @param mode modo de producao efetivo do item
 * @returns true quando a peca e montada com assets, sem a apresentadora
 */
export function isFacelessMode(mode: ProductionMode): boolean {
  return structureKindFor(mode) === "faceless";
}

/**
 * Nome do estagio de producao visual, no vocabulario do modo.
 * @param mode modo de producao efetivo do item
 * @returns `Agnes` para formato sem apresentador, `HeyGen` para formato com apresentadora
 */
export function renderStageLabel(mode: ProductionMode): string {
  return isFacelessMode(mode) ? "Agnes" : "HeyGen";
}

/**
 * Proximo passo quando o roteiro esta aprovado.
 *
 * Anunciar "HeyGen" num item de alcance fazia o operador duvidar do modo escolhido — e clicar
 * num botao que o portao recusa. O rotulo passa a dizer o que o portao faz.
 * @param mode modo de producao efetivo do item
 * @returns o proximo passo no vocabulario do modo
 */
export function approvedRenderStepLabel(mode: ProductionMode): string {
  return isFacelessMode(mode) ? "Gerar assets no Agnes" : "Preparar renderização HeyGen";
}

export function effectiveProductionMode(
  item: Pick<CalendarItem, "type" | "production_mode" | "production_mode_source" | "production_mode_locked">,
): ProductionMode {
  if (item.production_mode && (item.production_mode_source === "manual" || item.production_mode_locked)) {
    return item.production_mode;
  }

  return recommendedProductionModeForType(item.type).mode;
}

export function productionModeSourceText(
  item: Pick<CalendarItem, "type" | "production_mode" | "production_mode_source" | "production_mode_locked">,
): string {
  if (item.production_mode && (item.production_mode_source === "manual" || item.production_mode_locked)) {
    return "Escolha manual";
  }

  return recommendedProductionModeForType(item.type).shortLabel;
}
