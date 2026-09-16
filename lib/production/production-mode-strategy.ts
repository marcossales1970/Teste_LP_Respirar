import type { CalendarItem, ProductionMode } from "./context-pack";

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
