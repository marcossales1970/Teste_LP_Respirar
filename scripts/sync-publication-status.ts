import { existsSync, readFileSync } from "node:fs";
import { syncPublicationStatuses } from "../lib/production/publication-status";

/**
 * Fecha o loop de publicacao pela linha de comando.
 *
 * A leitura do status e a gravacao de volta vivem em
 * `lib/production/publication-status.ts`, compartilhadas com o painel do dashboard.
 * Exige o tunel da VPS aberto e as chaves do agendador no .env.local.
 */

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      const index = line.indexOf("=");
      if (!line || line.startsWith("#") || index < 1) continue;
      const name = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
      if (!process.env[name]) process.env[name] = value;
    }
  }
}

loadEnv();

const apenas = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : undefined;
const seco = process.argv.includes("--dry-run");

const relatorio = await syncPublicationStatuses({ only: apenas, dryRun: seco });

console.log(`recibos lidos: ${relatorio.recibosLidos} | publicados nesta rodada: ${relatorio.publicados}`);
for (const entrada of relatorio.entradas) {
  const situacao = entrada.providerStatus ?? "sem status";
  const observacao = entrada.note ? ` | ${entrada.note}` : "";
  const erro = entrada.publishError ? ` | erro: ${entrada.publishError}` : "";
  console.log(`  ${entrada.itemId}: ${situacao}${observacao}${erro}`);
}
if (seco) console.log("\n--dry-run: nada foi gravado.");
