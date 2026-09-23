import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brandPaths } from "../lib/production/brand-profile";
import { readEditorialCalendar, updateEditorialStatus } from "../lib/production/editorial-queue";
import type { PublicationDispatchReceipt } from "../lib/production/publication-dispatch";

/**
 * Fecha o loop de publicacao: le o status de cada post no agendador e grava de volta
 * no recibo, incluindo o erro por plataforma. Quando o post sai, a fila acompanha.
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

const webhook = process.env.SOCIAL_CONTENT_WEBHOOK_URL?.trim() ?? "";
const base = (process.env.SOCIAL_CONTENT_BASE_URL?.trim() || webhook.replace(/\/api\/v1\/.*$/, "")).replace(/\/+$/, "");
if (!base) throw new Error("Configure SOCIAL_CONTENT_WEBHOOK_URL no .env.local; o tunel da VPS precisa estar aberto.");
const token = process.env.SOCIAL_CONTENT_API_KEY?.trim();

type PostPlataforma = { platform?: string; status?: string; publish_error?: string };
type PostStatus = { status?: string; published_at?: string | null; platform_posts?: PostPlataforma[] };

const apenas = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const seco = process.argv.includes("--dry-run");
const receiptsRoot = path.join(brandPaths().productionRoot, "publicacao", "recibos");
if (!existsSync(receiptsRoot)) throw new Error(`Sem recibos em ${receiptsRoot}`);

const linhas: string[] = [];
let publicados = 0;

for (const nome of readdirSync(receiptsRoot).filter((entrada) => entrada.endsWith(".json"))) {
  const arquivo = path.join(receiptsRoot, nome);
  const recibo = JSON.parse(readFileSync(arquivo, "utf8")) as PublicationDispatchReceipt;
  if (apenas && recibo.itemId !== apenas) continue;

  const postId = recibo.externalPostId ?? recibo.externalId;
  if (!postId) {
    linhas.push(`  ${recibo.itemId}: sem id do agendador (recibo ${recibo.provider}); pulando`);
    continue;
  }

  const resposta = await fetch(`${base}/api/v1/posts/${postId}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  if (!resposta.ok) {
    linhas.push(`  ${recibo.itemId}: agendador respondeu HTTP ${resposta.status}`);
    continue;
  }

  const post = await resposta.json() as PostStatus;
  const erro = (post.platform_posts ?? []).map((plataforma) => plataforma.publish_error).find(Boolean);
  linhas.push(`  ${recibo.itemId}: ${post.status ?? "sem status"}${erro ? ` | erro: ${erro}` : ""}`);

  if (seco) continue;
  recibo.providerStatus = post.status;
  recibo.platformStatus = (post.platform_posts ?? []).map((plataforma) => ({
    platform: plataforma.platform,
    status: plataforma.status,
    publishError: plataforma.publish_error || undefined,
  }));
  if (post.published_at) recibo.publishedAt = post.published_at;
  recibo.updatedAt = new Date().toISOString();
  writeFileSync(arquivo, JSON.stringify(recibo, null, 2) + "\n", "utf8");

  if (post.status === "published") {
    const fila = await readEditorialCalendar();
    const item = fila.items.find((entrada) => entrada.id === recibo.itemId);
    if (item?.status === "blocked") {
      linhas.push(`  ${recibo.itemId}: publicado no agendador, mas retirado do fluxo; status da fila preservado`);
    } else {
      await updateEditorialStatus(recibo.itemId, "published");
    }
    publicados += 1;
  }
}

console.log(`recibos lidos: ${readdirSync(receiptsRoot).filter((entrada) => entrada.endsWith(".json")).length} | publicados nesta rodada: ${publicados}`);
linhas.forEach((linha) => console.log(linha));
if (seco) console.log("\n--dry-run: nada foi gravado.");
