import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brandPaths, getBrandCatalog } from "../lib/production/brand-profile";
import type { CalendarItem } from "../lib/production/context-pack";
import type { EffortLedger } from "../lib/production/effort-ledger";

/**
 * Coletor da segunda camada: le os insights do Instagram e grava nos mesmos campos
 * do ledger que o lancamento manual usa. Enquanto nao houver token, o caminho
 * `npm run ledger:result` continua sendo a forma de alimentar a curva.
 */

const GRAPH = "https://graph.facebook.com/v21.0";
/** Tolerancia entre o horario agendado e o horario real de publicacao. */
const JANELA_HORAS = 8;

/** Metricas do Instagram que tem significado equivalente no dicionario da marca. */
const MAPA = [
  { plataforma: "reach", marca: "alcance" },
  { plataforma: "shares", marca: "compartilhamentos" },
  { plataforma: "saves", marca: "salvamentos" },
  { plataforma: "comments", marca: "comentários relevantes" },
  { plataforma: "profile_visits", marca: "visitas ao perfil" },
] as const;

type Media = {
  id: string;
  caption?: string;
  permalink?: string;
  timestamp: string;
};

type Recibo = {
  itemId: string;
  scheduledAt?: string;
  caption?: string;
  externalId?: string;
};

function argumento(nome: string): string | null {
  const i = process.argv.indexOf(nome);
  return i >= 0 ? process.argv[i + 1] ?? null : null;
}

const seco = process.argv.includes("--dry-run");
const apenas = argumento("--only");

const token = process.env.IG_ACCESS_TOKEN?.trim();
const conta = process.env.IG_BUSINESS_ACCOUNT_ID?.trim();
if (!token || !conta) {
  throw new Error(
    "Configuracao ausente. Defina IG_ACCESS_TOKEN e IG_BUSINESS_ACCOUNT_ID no .env.local.\n"
    + "O token precisa das permissoes instagram_basic e instagram_manage_insights, de uma conta Business ou Creator.\n"
    + "Enquanto isso, use: npm run ledger:result -- --only <item> --set alcance=4200",
  );
}

async function graph<T>(caminho: string, campos: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH}/${caminho}`);
  Object.entries(campos).forEach(([chave, valor]) => url.searchParams.set(chave, valor));
  url.searchParams.set("access_token", token as string);

  const resposta = await fetch(url);
  const corpo = (await resposta.json()) as { data?: T; error?: { message?: string } };
  if (!resposta.ok || corpo.error) throw new Error(`Instagram recusou ${caminho}: ${corpo.error?.message ?? resposta.statusText}`);

  return corpo as T;
}

const productionRoot = brandPaths().productionRoot;
const calendar = JSON.parse(readFileSync(brandPaths().calendar, "utf8")) as { items: CalendarItem[] };
const recibos = calendar.items
  .map((item) => {
    const file = path.join(productionRoot, "publicacao", "recibos", `${item.id}.json`);
    return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Recibo) : null;
  })
  .filter((recibo): recibo is Recibo => Boolean(recibo));

/** Casa o post com o item pelo horario agendado; sem horario proximo, nao arrisca palpite. */
function itemDoPost(media: Media): { item: CalendarItem; motivo: string } | null {
  const publicado = Date.parse(media.timestamp);
  const candidatos = recibos
    .filter((recibo) => recibo.scheduledAt)
    .map((recibo) => ({ recibo, distancia: Math.abs(Date.parse(recibo.scheduledAt as string) - publicado) / 36e5 }))
    .filter((candidato) => candidato.distancia <= JANELA_HORAS)
    .sort((a, b) => a.distancia - b.distancia);

  const melhor = candidatos[0];
  if (!melhor) return null;
  const item = calendar.items.find((entry) => entry.id === melhor.recibo.itemId);
  if (!item) return null;

  return { item, motivo: `${melhor.distancia.toFixed(1)}h do horario agendado` };
}

const { profile } = getBrandCatalog();
const lista = await graph<{ data: Media[] }>(`${conta}/media`, {
  fields: "id,caption,permalink,timestamp",
  limit: "50",
});

const linhas: string[] = [];
const gravados: Array<{ itemId: string; metricas: Record<string, number> }> = [];

for (const media of lista.data) {
  const casado = itemDoPost(media);
  if (!casado) {
    linhas.push(`  sem item correspondente: ${media.timestamp} ${media.permalink ?? media.id}`);
    continue;
  }
  if (apenas && casado.item.id !== apenas) continue;

  const insights = await graph<{ data: Array<{ name: string; values?: Array<{ value: number }>; total_value?: { value: number } }> }>(
    `${media.id}/insights`,
    { metric: MAPA.map((par) => par.plataforma).join(",") },
  );

  const metricas: Record<string, number> = {};
  const naoMapeadas: string[] = [];
  insights.data.forEach((serie) => {
    const valor = serie.total_value?.value ?? serie.values?.[0]?.value;
    if (typeof valor !== "number") return;
    const par = MAPA.find((entrada) => entrada.plataforma === serie.name);
    if (!par) {
      naoMapeadas.push(serie.name);
      return;
    }
    if (!profile.metrics[casado.item.type].includes(par.marca)) return;
    metricas[par.marca] = valor;
  });

  linhas.push(`  ${casado.item.id}: ${Object.entries(metricas).map(([nome, valor]) => `${nome}=${valor}`).join("  ") || "nenhuma metrica equivalente"}${naoMapeadas.length ? `  (ignoradas: ${naoMapeadas.join(", ")})` : ""}  [${casado.motivo}]`);
  if (Object.keys(metricas).length) gravados.push({ itemId: casado.item.id, metricas });
}

console.log(`posts lidos: ${lista.data.length} | casados: ${gravados.length}`);
linhas.forEach((linha) => console.log(linha));

if (seco) {
  console.log("\n--dry-run: nada foi gravado. Rode sem a flag para registrar no ledger.");
} else {
  const agora = new Date().toISOString();
  gravados.forEach(({ itemId, metricas }) => {
    const file = path.join(productionRoot, "ledger", `${itemId}.json`);
    if (!existsSync(file)) return;
    const ledger = JSON.parse(readFileSync(file, "utf8")) as EffortLedger;
    Object.entries(metricas).forEach(([nome, valor]) => { ledger.result[nome] = valor; });
    ledger.resultUpdatedAt = agora;
    writeFileSync(file, JSON.stringify(ledger, null, 2) + "\n", "utf8");
  });
  console.log(`\nledgers atualizados: ${gravados.length}`);
}
