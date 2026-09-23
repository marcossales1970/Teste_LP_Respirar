import { structureKindFor, type StructureKind } from "./brand-profile";
import type { ProductionMode, ProductionModeSource } from "./context-pack";
import { recommendedProductionModeForType } from "./production-mode-strategy";
import type { EditorialFunction } from "./target-catalog";

/**
 * Portao de modo do render: o HeyGen produz a apresentadora falando, entao so
 * itens planejados no formato com apresentador podem ser enviados para la.
 * Sem este portao, um item marcado como Video Agnes era renderizado como avatar.
 */
export type HeyGenGateInput = {
  type: EditorialFunction;
  productionMode?: ProductionMode;
  productionModeSource?: ProductionModeSource;
  productionModeLocked?: boolean;
  scriptStructureKind?: StructureKind;
};

export type HeyGenGateResult =
  | { ok: true; kind: StructureKind }
  | { ok: false; kind: StructureKind; reason: string };

/**
 * Decide se um item pode ir para o HeyGen.
 * @param input funcao editorial, modo planejado e formato do roteiro, quando houver
 * @returns ok com o formato, ou o motivo do bloqueio
 */
export function checkHeyGenGate(input: HeyGenGateInput): HeyGenGateResult {
  const modo = input.productionMode ?? recommendedProductionModeForType(input.type).mode;
  const kind = structureKindFor(modo);

  if (kind === "faceless") {
    const travado = input.productionModeSource === "manual" || input.productionModeLocked === true;
    return {
      ok: false,
      kind,
      reason: `planejado como ${modo}, formato sem apresentador, e o HeyGen renderiza a apresentadora falando.`
        + (travado
          ? " A escolha esta travada como manual: destrave e troque para Avatar Cassia se a pauta realmente pedir presenca humana."
          : " Troque o modo para Avatar Cassia no dashboard se a pauta pedir presenca humana; a escolha fica registrada como manual."),
    };
  }

  if (input.scriptStructureKind === "faceless") {
    return {
      ok: false,
      kind,
      reason: "o roteiro foi escrito para formato sem apresentador e nao abre com a marca. Troque o modo e regere o roteiro antes de enviar.",
    };
  }

  return { ok: true, kind };
}

/**
 * Interrompe o envio quando o item nao pode ser renderizado como avatar.
 * @param input mesmo contrato de checkHeyGenGate
 */
export function assertHeyGenGate(input: HeyGenGateInput): void {
  const resultado = checkHeyGenGate(input);
  if (!resultado.ok) throw new Error(`Render bloqueado pelo portao de modo: ${resultado.reason}`);
}
