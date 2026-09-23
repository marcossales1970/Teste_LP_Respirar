import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getBrandCatalog } from "../lib/production/brand-profile";
import type { CalendarItem } from "../lib/production/context-pack";
import type { EffortLedger } from "../lib/production/effort-ledger";

const productionRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao");
const calendarPath = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "conteudo-cassia", "13-calendario-lancamento-30-dias.json");
const { profile } = getBrandCatalog();

function argumento(nome: string): string | null {
  const i = process.argv.indexOf(nome);
  return i >= 0 ? process.argv[i + 1] ?? null : null;
}

const apenas = argumento("--only");
const arquivo = argumento("--from");
/** Valores vindos de --set metrica=valor, repetivel. Evita JSON no shell, onde aspas se perdem. */
const sets = process.argv.reduce<string[]>((acc, arg, i) => (arg === "--set" && process.argv[i + 1] ? [...acc, process.argv[i + 1]] : acc), []);
const calendar = JSON.parse(readFileSync(calendarPath, "utf8")) as { items: CalendarItem[] };
const ledgerRoot = path.join(productionRoot, "ledger");

type Entrada = Record<string, Record<string, number>>;
let entradas: Entrada;
if (arquivo) {
  entradas = JSON.parse(readFileSync(arquivo, "utf8")) as Entrada;
} else if (apenas && sets.length) {
  const metricas: Record<string, number> = {};
  for (const par of sets) {
    const separador = par.lastIndexOf("=");
    if (separador < 1) throw new Error(`Use --set metrica=valor. Recebido: ${par}`);
    metricas[par.slice(0, separador).trim()] = Number(par.slice(separador + 1).trim());
  }
  entradas = { [apenas]: metricas };
} else {
  throw new Error('Uso: npm run ledger:result -- --only <item> --set alcance=4200 --set "retenção inicial=38"  |  --from <arquivo.json>');
}

const agora = new Date().toISOString();
const registrados: string[] = [];

for (const [itemId, metricas] of Object.entries(entradas)) {
  const item = calendar.items.find((candidato) => candidato.id === itemId);
  if (!item) throw new Error(`Item nao encontrado na fila: ${itemId}`);
  const file = path.join(ledgerRoot, `${itemId}.json`);
  if (!existsSync(file)) throw new Error(`Ledger ausente para ${itemId}. Rode npm run ledger:build antes.`);
  const ledger = JSON.parse(readFileSync(file, "utf8")) as EffortLedger;
  const permitidas = profile.metrics[item.type];

  for (const [nome, valor] of Object.entries(metricas)) {
    if (!permitidas.includes(nome)) {
      throw new Error(`Metrica desconhecida para ${item.type.toUpperCase()}: "${nome}". Validas: ${permitidas.join(", ")}.`);
    }
    if (typeof valor !== "number" || Number.isNaN(valor)) throw new Error(`Valor nao numerico em "${nome}": ${String(valor)}`);
    ledger.result[nome] = valor;
  }
  ledger.resultUpdatedAt = agora;
  writeFileSync(file, JSON.stringify(ledger, null, 2) + "\n", "utf8");
  registrados.push(`${itemId}: ${Object.keys(metricas).join(", ")}`);
}

console.log(`resultados registrados em ${registrados.length} item(ns)`);
registrados.forEach((linha) => console.log(`  ${linha}`));
console.log("\nMetricas por funcao editorial (definidas na marca):");
(["alc", "aut", "pro"] as const).forEach((tipo) => console.log(`  ${tipo.toUpperCase()}: ${profile.metrics[tipo].join(", ")}`));
