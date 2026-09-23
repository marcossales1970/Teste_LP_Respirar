import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getBrandCatalog, structureKindFor } from "../lib/production/brand-profile";
import type { CalendarItem } from "../lib/production/context-pack";
import { aggregateLedgers, buildEffortLedger, type EffortLedger } from "../lib/production/effort-ledger";
import { recommendedProductionModeForType } from "../lib/production/production-mode-strategy";
import { brandPaths } from "../lib/production/brand-profile";

const productionRoot = () => brandPaths().productionRoot;
const calendarPath = () => brandPaths().calendar;

function ler<T>(file: string): T | null {
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

const apenas = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const relatar = process.argv.includes("--report");
/** Relatorio e leitura: so grava quando a intencao e construir, para nao sujar a arvore a cada consulta. */
const construir = !relatar || process.argv.includes("--build");
const { profile } = getBrandCatalog();
const calendar = ler<{ items: CalendarItem[] }>(calendarPath());
if (!calendar) throw new Error(`Calendario nao encontrado: ${calendarPath()}`);

const ledgerRoot = () => path.join(productionRoot(), "ledger");
mkdirSync(ledgerRoot(), { recursive: true });
const agora = new Date().toISOString();
const ledgers: EffortLedger[] = [];

for (const item of calendar.items) {
  if (apenas && item.id !== apenas) continue;
  const file = path.join(ledgerRoot(), `${item.id}.json`);
  const productionMode = item.production_mode ?? recommendedProductionModeForType(item.type).mode;
  const ledger = buildEffortLedger({
    item,
    brandId: profile.id,
    productionMode,
    structureKind: structureKindFor(productionMode),
    hasAuthoredCopy: existsSync(path.join(productionRoot(), "copias", `${item.id}.json`)),
    script: ler<{ revision?: number }>(path.join(productionRoot(), "roteiros", `${item.id}.json`)),
    render: ler<{ status?: string }>(path.join(productionRoot(), "renders", `${item.id}.json`)),
    preflight: ler<{ walletRemainingUsd?: number | null }>(path.join(productionRoot(), "renders", "preflight", `${item.id}.json`)),
    metricNames: profile.metrics[item.type],
    now: agora,
  }, ler<EffortLedger>(file));
  if (construir) writeFileSync(file, JSON.stringify(ledger, null, 2) + "\n", "utf8");
  ledgers.push(construir ? ledger : (ler<EffortLedger>(file) ?? ledger));
}

const pendentes = ledgers.filter((l) => Object.values(l.result).every((valor) => valor === null)).length;
console.log(`${construir ? "ledgers gravados" : "ledgers lidos"}: ${ledgers.length} | aguardando resultado: ${pendentes}`);

if (relatar) {
  console.log("\ngrupo".padEnd(38) + "itens  rev.med  lead(h)  rejeitados  com resultado");
  aggregateLedgers(ledgers).forEach((grupo) => {
    console.log(
      grupo.grupo.padEnd(38)
      + String(grupo.itens).padStart(5)
      + String(grupo.revisoesMedias).padStart(8)
      + String(grupo.leadTimeMedioHoras ?? "-").padStart(9)
      + String(grupo.rendersRejeitados).padStart(12)
      + String(grupo.resultadosRegistrados).padStart(15),
    );
  });
  const comResultado = aggregateLedgers(ledgers).filter((grupo) => Object.keys(grupo.somaResultados).length);
  if (comResultado.length) {
    console.log("\nresultado somado por grupo");
    comResultado.forEach((grupo) => {
      console.log(`  ${grupo.grupo}: ${Object.entries(grupo.somaResultados).map(([nome, valor]) => `${nome}=${valor}`).join("  ")}`);
    });
  } else {
    console.log("\nnenhum resultado registrado ainda: use npm run ledger:result para lancar as metricas da plataforma");
  }
}
