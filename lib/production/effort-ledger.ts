import type { CalendarItem } from "./context-pack";

/** Transicao de status registrada pelo pipeline, com o instante em que ocorreu. */
export type StatusTransition = { status: string; at: string };

/** Faixa de esforco da peca. Autoral quando existe copy escrita por item. */
export type EffortTier = "padrao" | "autoral";

export type EffortLedger = {
  id: string;
  brandId: string;
  day: number;
  slot: number;
  type: string;
  target: string;
  phase: string;
  productionMode: string;
  structureKind: string;
  effortTier: EffortTier;
  observedSince: string;
  effort: {
    scriptRevisions: number;
    rendersSubmitted: number;
    rendersRejected: number;
    walletBeforeUsd: number | null;
    timeInStatusHours: Record<string, number>;
    leadTimeHours: number | null;
  };
  result: Record<string, number | null>;
  resultUpdatedAt: string | null;
  updatedAt: string;
};

/** Estados finais: parar o cronometro neles evita inflar o tempo em producao. */
const FINAIS = new Set(["published"]);

function horas(de: string, ate: string): number {
  return Math.max(0, Math.round(((Date.parse(ate) - Date.parse(de)) / 36e5) * 100) / 100);
}

/** Distribui o tempo observado entre os status por onde o item passou. */
export function summarizeStatusTime(
  history: StatusTransition[],
  observedSince: string,
  currentStatus: string,
  now: string,
): { timeInStatusHours: Record<string, number>; leadTimeHours: number | null } {
  const tempo: Record<string, number> = {};
  const trilha = history.length ? history : [{ status: currentStatus, at: observedSince }];

  trilha.forEach((entrada, indice) => {
    const inicio = indice === 0 && observedSince < entrada.at ? observedSince : entrada.at;
    const proxima = trilha[indice + 1];
    const fim = proxima ? proxima.at : (FINAIS.has(entrada.status) ? entrada.at : now);
    tempo[entrada.status] = Math.round(((tempo[entrada.status] ?? 0) + horas(inicio, fim)) * 100) / 100;
  });

  const primeiro = trilha[0]?.at ?? observedSince;
  const ultimo = trilha[trilha.length - 1];
  const leadTimeHours = ultimo && FINAIS.has(ultimo.status) ? horas(primeiro, ultimo.at) : null;

  return { timeInStatusHours: tempo, leadTimeHours };
}

export type LedgerInput = {
  item: CalendarItem;
  brandId: string;
  structureKind: string;
  productionMode: string;
  hasAuthoredCopy: boolean;
  script?: { revision?: number } | null;
  render?: { status?: string } | null;
  preflight?: { walletRemainingUsd?: number | null } | null;
  metricNames: string[];
  now: string;
};

/**
 * Monta o ledger de um item. O que o operador ja registrou em `result` e preservado.
 * @param input dados derivados dos artefatos do item
 * @param previous ledger anterior, quando existir
 * @returns ledger pronto para gravacao
 */
export function buildEffortLedger(input: LedgerInput, previous: EffortLedger | null): EffortLedger {
  const { item, now } = input;
  const observedSince = previous?.observedSince ?? item.status_history?.[0]?.at ?? now;
  const { timeInStatusHours, leadTimeHours } = summarizeStatusTime(
    item.status_history ?? [],
    observedSince,
    item.status,
    now,
  );
  const resultado = Object.fromEntries(input.metricNames.map((nome) => [nome, previous?.result?.[nome] ?? null]));

  return {
    id: item.id,
    brandId: input.brandId,
    day: item.day,
    slot: item.slot,
    type: item.type,
    target: item.target,
    phase: item.phase,
    productionMode: input.productionMode,
    structureKind: input.structureKind,
    effortTier: input.hasAuthoredCopy ? "autoral" : "padrao",
    observedSince,
    effort: {
      scriptRevisions: input.script?.revision ?? 0,
      rendersSubmitted: input.render ? 1 : 0,
      rendersRejected: input.render?.status === "failed" ? 1 : 0,
      walletBeforeUsd: input.preflight?.walletRemainingUsd ?? null,
      timeInStatusHours,
      leadTimeHours,
    },
    result: resultado,
    resultUpdatedAt: previous?.resultUpdatedAt ?? null,
    updatedAt: now,
  };
}

export type LedgerGroup = {
  grupo: string;
  itens: number;
  revisoesMedias: number;
  leadTimeMedioHoras: number | null;
  rendersRejeitados: number;
  resultadosRegistrados: number;
  somaResultados: Record<string, number>;
};

/**
 * Agrupa os ledgers para leitura da curva de esforco por faixa, funcao e formato.
 * @param ledgers ledgers de todos os itens
 * @returns um grupo por combinacao de faixa, tipo e modo
 */
export function aggregateLedgers(ledgers: EffortLedger[]): LedgerGroup[] {
  const grupos = new Map<string, EffortLedger[]>();
  ledgers.forEach((ledger) => {
    const chave = `${ledger.effortTier} / ${ledger.type} / ${ledger.productionMode}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), ledger]);
  });

  return [...grupos.entries()].map(([grupo, itens]) => {
    const comLeadTime = itens.filter((ledger) => ledger.effort.leadTimeHours !== null);
    return {
      grupo,
      itens: itens.length,
      revisoesMedias: Math.round((itens.reduce((soma, l) => soma + l.effort.scriptRevisions, 0) / itens.length) * 100) / 100,
      leadTimeMedioHoras: comLeadTime.length
        ? Math.round((comLeadTime.reduce((soma, l) => soma + (l.effort.leadTimeHours ?? 0), 0) / comLeadTime.length) * 100) / 100
        : null,
      rendersRejeitados: itens.reduce((soma, l) => soma + l.effort.rendersRejected, 0),
      resultadosRegistrados: itens.filter((ledger) => Object.values(ledger.result).some((valor) => valor !== null)).length,
      somaResultados: itens.reduce((soma, ledger) => {
        Object.entries(ledger.result).forEach(([nome, valor]) => {
          if (valor !== null) soma[nome] = Math.round(((soma[nome] ?? 0) + valor) * 100) / 100;
        });
        return soma;
      }, {} as Record<string, number>),
    };
  }).sort((a, b) => a.grupo.localeCompare(b.grupo));
}
