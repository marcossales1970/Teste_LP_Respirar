import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brandPaths } from "./brand-profile";
import { readEditorialCalendar, updateEditorialStatus } from "./editorial-queue";
import type { PublicationDispatchReceipt } from "./publication-dispatch";

/**
 * Estado de publicacao de um item, na forma que o painel mostra.
 *
 * `sem_envio` cobre o item que aprovou mas ainda nao foi despachado; `na_fila` e o despacho
 * gravado sem agendador configurado (outbox local), que ainda nao chegou ao BrightBean.
 */
export type PublicationState = "publicado" | "agendado" | "falhou" | "na_fila" | "sem_envio";

/**
 * Traduz um recibo de despacho no estado que o operador precisa ver.
 * @param receipt recibo do item, ou null quando nunca houve envio
 * @returns o estado legivel do item
 */
export function publicationState(receipt: PublicationDispatchReceipt | null): PublicationState {
  if (!receipt) return "sem_envio";
  if (receipt.status === "failed") return "falhou";
  if (receipt.providerStatus === "published" || receipt.publishedAt) return "publicado";
  if (receipt.providerStatus === "scheduled" || receipt.status === "sent") return "agendado";
  return "na_fila";
}

/**
 * Caminho da pasta de recibos de despacho do projeto ativo.
 * @returns caminho absoluto de `producao/publicacao/recibos`
 */
export function publicationReceiptsRoot(): string {
  return path.join(brandPaths().productionRoot, "publicacao", "recibos");
}

/**
 * Le todos os recibos de despacho gravados.
 * @returns recibos ordenados do agendamento mais distante para o mais proximo
 */
export function listPublicationReceipts(): PublicationDispatchReceipt[] {
  const raiz = publicationReceiptsRoot();
  if (!existsSync(raiz)) return [];
  return readdirSync(raiz)
    .filter((nome) => nome.endsWith(".json"))
    .map((nome) => JSON.parse(readFileSync(path.join(raiz, nome), "utf8")) as PublicationDispatchReceipt)
    .sort((a, b) => String(b.scheduledAt ?? "").localeCompare(String(a.scheduledAt ?? "")));
}

/**
 * Resolve a base da API do agendador a partir da configuracao do ambiente.
 * @returns base sem barra final, como `https://localhost:8443`
 */
export function publicationSchedulerBase(): string {
  const webhook = process.env.SOCIAL_CONTENT_WEBHOOK_URL?.trim() ?? "";
  const base = (process.env.SOCIAL_CONTENT_BASE_URL?.trim() || webhook.replace(/\/api\/v1\/.*$/, "")).replace(/\/+$/, "");
  if (!base) throw new Error("Configure SOCIAL_CONTENT_WEBHOOK_URL no .env.local; o tunel da VPS precisa estar aberto.");
  return base;
}

export type PublicationSyncEntry = {
  itemId: string;
  providerStatus?: string;
  publishError?: string;
  published: boolean;
  note?: string;
};

export type PublicationSyncReport = {
  recibosLidos: number;
  publicados: number;
  entradas: PublicationSyncEntry[];
};

/**
 * Le no agendador o estado de cada post despachado e grava de volta no recibo.
 *
 * Quando o post ja saiu, a fila editorial acompanha — exceto para item retirado do fluxo,
 * cujo status e preservado. Sem `dryRun`, escreve recibos e status da fila.
 * @param opcoes `only` limita a um item; `dryRun` apenas relata
 * @returns quantos recibos foram lidos e o que o agendador respondeu por item
 */
export async function syncPublicationStatuses(opcoes: { only?: string; dryRun?: boolean } = {}): Promise<PublicationSyncReport> {
  const base = publicationSchedulerBase();
  const token = process.env.SOCIAL_CONTENT_API_KEY?.trim();
  const raiz = publicationReceiptsRoot();
  const nomes = existsSync(raiz) ? readdirSync(raiz).filter((nome) => nome.endsWith(".json")) : [];
  const entradas: PublicationSyncEntry[] = [];
  let publicados = 0;

  for (const nome of nomes) {
    const arquivo = path.join(raiz, nome);
    const recibo = JSON.parse(readFileSync(arquivo, "utf8")) as PublicationDispatchReceipt;
    if (opcoes.only && recibo.itemId !== opcoes.only) continue;

    const postId = recibo.externalPostId ?? recibo.externalId;
    if (!postId) {
      entradas.push({ itemId: recibo.itemId, published: false, note: `sem id do agendador (recibo ${recibo.provider})` });
      continue;
    }

    const resposta = await fetch(`${base}/api/v1/posts/${postId}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
    if (!resposta.ok) {
      entradas.push({ itemId: recibo.itemId, published: false, note: `agendador respondeu HTTP ${resposta.status}` });
      continue;
    }

    const post = (await resposta.json()) as {
      status?: string;
      published_at?: string | null;
      platform_posts?: Array<{ platform?: string; status?: string; publish_error?: string }>;
    };
    const erro = (post.platform_posts ?? []).map((plataforma) => plataforma.publish_error).find(Boolean);
    entradas.push({ itemId: recibo.itemId, providerStatus: post.status, publishError: erro || undefined, published: post.status === "published" });

    if (opcoes.dryRun) continue;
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
        entradas[entradas.length - 1].note = "publicado no agendador, mas retirado do fluxo; status da fila preservado";
      } else {
        await updateEditorialStatus(recibo.itemId, "published");
      }
      publicados += 1;
    }
  }

  return { recibosLidos: nomes.length, publicados, entradas };
}
