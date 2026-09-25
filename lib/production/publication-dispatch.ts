import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CalendarItem } from "./context-pack";
import { assertPublicationManifest, SATISFIED_HUMAN_GATE, type PublicationManifest, type PublicationManifestItem } from "./publication-contract";
import { brandPaths } from "./brand-profile";

export type PublicationPlatform = "instagram" | "facebook" | "youtube_shorts" | "tiktok" | "linkedin";

export type PublicationDispatchStatus = "queued" | "sent" | "failed";

export type PublicationDispatchRequest = {
  itemId: string;
  platforms: PublicationPlatform[];
  scheduledAt: string;
  timezone: string;
  caption: string;
};

export type PublicationDispatchReceipt = {
  id: string;
  itemId: string;
  status: PublicationDispatchStatus;
  provider: "social-content-ai" | "local-outbox";
  idempotencyKey: string;
  scheduledAt: string;
  timezone: string;
  platforms: PublicationPlatform[];
  caption: string;
  manifestPath: string;
  payloadPath: string;
  createdAt: string;
  updatedAt: string;
  externalId?: string;
  externalPostId?: string;
  externalStatusUrl?: string;
  failureReason?: string;
  /** O que o agendador diz sobre o post, depois de sincronizar. */
  providerStatus?: string;
  platformStatus?: Array<{ platform?: string; status?: string; publishError?: string }>;
  publishedAt?: string;
};

type SocialContentResponse = {
  id?: string;
  jobId?: string;
  statusUrl?: string;
  // O bridge do Metodo 3R responde em snake_case; os campos em camelCase ficam
  // aceitos para nao quebrar um agendador que responda no outro formato.
  postId?: string;
  post_id?: string;
  status_url?: string;
};

/**
 * Le a resposta do agendador aceitando os dois formatos de nome de campo.
 * O bridge do Metodo 3R responde em snake_case (post_id, status_url); um agendador
 * proprio pode responder em camelCase. Sem isso o status nunca era guardado.
 * @param data corpo ja decodificado da resposta do agendador
 * @returns identificadores externos do post e a URL para consultar o status
 */
export function readSchedulerResponse(data: SocialContentResponse): {
  externalId?: string;
  externalPostId?: string;
  externalStatusUrl?: string;
} {
  const externalPostId = data.post_id ?? data.postId ?? data.id ?? data.jobId;
  return {
    externalId: data.id ?? data.jobId,
    externalPostId,
    externalStatusUrl: data.status_url ?? data.statusUrl
      ?? (externalPostId ? `/api/v1/posts/${externalPostId}` : undefined),
  };
}

const productionRoot = () => brandPaths().productionRoot;
const approvedManifestPath = () => path.join(productionRoot(), "aprovados", "manifest.json");
const dispatchRoot = () => path.join(productionRoot(), "publicacao");
const outboxRoot = () => path.join(dispatchRoot(), "outbox");
const receiptsRoot = () => path.join(dispatchRoot(), "recibos");

export function defaultPublicationCaption(item: Pick<PublicationManifestItem, "title"> & { qaNotes?: string[] }): string {
  const note = item.qaNotes?.[0]?.trim();
  return [item.title, note].filter(Boolean).join("\n\n");
}

/**
 * Escolhe a legenda que o formulario de envio pre-preenche.
 *
 * O manifesto guarda um rotulo interno (titulo do item mais a nota de revisao), que nao
 * serve para publicar: o titulo e um identificador como `tecnica-generica-aut`, e a nota e
 * texto de trabalho. A legenda publicavel vive no roteiro; sem roteiro, cai para o rotulo,
 * porque enviar campo vazio e pior do que enviar um texto a corrigir.
 * @param scriptCaption legenda escrita no roteiro do item, quando existir
 * @param item item do manifesto aprovado
 * @returns a legenda a mostrar no formulario
 */
const HASHTAGS_BY_EDITORIAL_TYPE: Record<PublicationManifestItem["type"], string[]> = {
  alc: ["#Metodo3R", "#RespiracaoConsciente", "#Autopercepcao"],
  aut: ["#Metodo3R", "#EducacaoEmSaude", "#Respiracao"],
  pro: ["#Metodo3R", "#RespiracaoConsciente", "#AvaliacaoRespiratoria"],
};

export function editorialHashtags(type?: PublicationManifestItem["type"]): string[] {
  return type ? [...HASHTAGS_BY_EDITORIAL_TYPE[type]] : [];
}

function appendEditorialHashtags(caption: string, type?: PublicationManifestItem["type"]): string {
  const hashtags = editorialHashtags(type);
  if (hashtags.every((hashtag) => caption.includes(hashtag))) return caption;
  return `${caption.trim()}${caption.trim() ? "\n\n" : ""}${hashtags.join(" ")}`;
}

export function publicationCaptionFor(
  scriptCaption: string | null | undefined,
  item: Pick<PublicationManifestItem, "title"> & { qaNotes?: string[]; type?: PublicationManifestItem["type"] },
): string {
  const doRoteiro = (scriptCaption ?? "").trim();
  return appendEditorialHashtags(doRoteiro || defaultPublicationCaption(item), item.type);
}

function padDatePart(value: number): string {
  return String(value).padStart(2, "0");
}

export function defaultPublicationScheduleLocalValue(
  item: Pick<CalendarItem, "day" | "slot">,
  baseDate = new Date(),
): string {
  const scheduledAt = new Date(baseDate);
  const slotHours: Record<number, number> = { 1: 9, 2: 13, 3: 18, 4: 21 };
  scheduledAt.setHours(slotHours[item.slot] ?? 9, 0, 0, 0);
  scheduledAt.setDate(scheduledAt.getDate() + Math.max(0, item.day - 1) + 1);

  return [
    scheduledAt.getFullYear(),
    padDatePart(scheduledAt.getMonth() + 1),
    padDatePart(scheduledAt.getDate()),
  ].join("-") + `T${padDatePart(scheduledAt.getHours())}:${padDatePart(scheduledAt.getMinutes())}`;
}

/**
 * Deriva a base de `/posts` a partir do endpoint de importacao configurado.
 *
 * O bridge expoe a importacao em `.../posts/imports/metodo3r/` e a edicao de um post ja
 * enviado em `.../posts/{id}`. Sem essa base nao da para editar em vez de criar outro post.
 * @param endpoint URL de importacao configurada em SOCIAL_CONTENT_WEBHOOK_URL
 * @returns base de `/posts`, ou null quando a URL nao segue esse padrao
 */
export function publicationPostsBase(endpoint: string): string | null {
  const marcador = "imports/metodo3r/";
  const posicao = endpoint.indexOf(marcador);
  return posicao < 0 ? null : endpoint.slice(0, posicao);
}

/**
 * Mede o deslocamento de um fuso em relacao a UTC no instante informado.
 * @param utcMs instante em milissegundos desde a epoch
 * @param timeZone fuso IANA, como `America/Sao_Paulo`
 * @returns deslocamento em milissegundos (negativo a oeste de Greenwich)
 */
function zoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatador = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const partes = Object.fromEntries(formatador.formatToParts(new Date(utcMs)).map((parte) => [parte.type, parte.value]));
  const comoUtc = Date.UTC(
    Number(partes.year),
    Number(partes.month) - 1,
    Number(partes.day),
    Number(partes.hour) % 24,
    Number(partes.minute),
    Number(partes.second),
  );
  return comoUtc - utcMs;
}

/**
 * Converte a data escolhida no dashboard para o instante UTC que o agendador espera.
 *
 * O campo `scheduledAt` do formulario e hora de parede local (`2026-10-23T09:00`) e o fuso
 * viaja separado. O bridge guarda o valor como veio e documenta esse campo como UTC, entao
 * enviar a hora local crua publicava tres horas antes do escolhido em Sao Paulo.
 * @param localValue data e hora locais sem fuso, como o formulario envia
 * @param timeZone fuso IANA escolhido para o agendamento
 * @returns o mesmo instante em ISO 8601 com `Z`
 */
export function publicationScheduledAtUtc(localValue: string, timeZone: string): string {
  const valor = localValue.trim();
  // Um valor que ja traz fuso (ou `Z`) e um instante absoluto: respeitamos o que veio, em vez
  // de aplicar o campo `timezone` por cima.
  if (/(?:Z|[+-]\d{2}:?\d{2})$/.test(valor)) return new Date(valor).toISOString();
  const encontrado = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(valor);
  if (!encontrado) throw new Error(`Horario de agendamento invalido: ${localValue}`);
  const [, ano, mes, dia, hora, minuto, segundo = "0"] = encontrado;
  const comoSeFosseUtc = Date.UTC(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(minuto), Number(segundo));
  // O deslocamento depende do instante, entao a primeira estimativa corrige o caso comum e a
  // segunda resolve a virada de horario de verao.
  const primeiraEstimativa = comoSeFosseUtc - zoneOffsetMs(comoSeFosseUtc, timeZone);
  return new Date(comoSeFosseUtc - zoneOffsetMs(primeiraEstimativa, timeZone)).toISOString();
}

/**
 * Calcula a chave que identifica um despacho e impede o envio repetido do mesmo conteudo.
 *
 * A ponte identifica a requisicao pelo corpo inteiro: reutilizar a chave com um corpo
 * diferente responde 422, em vez de repetir a resposta anterior. Como a legenda vai no
 * corpo, ela precisa entrar aqui tambem; sem isso, corrigir a legenda e reenviar falha.
 * @param request plataformas, horario, fuso e legenda escolhidos
 * @param item item do manifesto escolhido para despacho
 * @returns chave em hexadecimal, estavel enquanto o conteudo nao mudar
 */
export function publicationDispatchIdempotencyKey(request: PublicationDispatchRequest, item: PublicationManifestItem): string {
  return createHash("sha256")
    .update(JSON.stringify({
      itemId: request.itemId,
      platforms: [...request.platforms].sort(),
      scheduledAt: request.scheduledAt,
      timezone: request.timezone,
      caption: request.caption,
      video: item.video,
      selectedImage: item.selectedImage,
    }))
    .digest("hex");
}

export async function readApprovedPublicationManifest(): Promise<PublicationManifest> {
  return JSON.parse(await readFile(approvedManifestPath(), "utf8")) as PublicationManifest;
}

export async function readPublicationReceipt(itemId: string): Promise<PublicationDispatchReceipt | null> {
  try {
    return JSON.parse(await readFile(path.join(receiptsRoot(), `${itemId}.json`), "utf8")) as PublicationDispatchReceipt;
  } catch {
    return null;
  }
}

/**
 * Monta o corpo enviado ao agendador para um item ja aprovado.
 *
 * Envia `SATISFIED_HUMAN_GATE` no lugar do portao declarado pelo manifesto: esta funcao so
 * e chamada sobre o manifesto aprovado, e a ponte do Metodo 3R agenda em vez de criar
 * rascunho quando o portao chega satisfeito.
 * @param manifest manifesto publicavel aprovado
 * @param item item do manifesto escolhido para despacho
 * @param request plataformas, horario, fuso e legenda escolhidos
 * @param idempotencyKey chave que evita despachar duas vezes o mesmo slot
 * @returns corpo do despacho, com o portao humano ja satisfeito
 */
export function publicationDispatchPayload(
  manifest: PublicationManifest,
  item: PublicationManifestItem,
  request: PublicationDispatchRequest,
  idempotencyKey: string,
): Record<string, unknown> {
  return {
    project: manifest.project,
    brand: manifest.brand,
    presenter: manifest.presenter,
    language: manifest.language,
    humanGate: SATISFIED_HUMAN_GATE,
    item: {
      id: item.id,
      type: item.type,
      title: item.title,
      video: item.video,
      selectedImage: item.selectedImage,
      alternateImages: item.alternateImages,
      qaNotes: item.qaNotes,
      // O bridge declara `durationSeconds` como inteiro. O artefato do render traz 30.92, e a
      // fracao faz a ponte responder 422 antes de criar o post: a conversao acontece aqui,
      // na fronteira, em vez de deixar o dado do pipeline chegar invalido do outro lado.
      durationSeconds: item.durationSeconds === undefined ? undefined : Math.round(item.durationSeconds),
    },
    schedule: {
      platforms: request.platforms,
      scheduledAt: publicationScheduledAtUtc(request.scheduledAt, request.timezone),
      timezone: request.timezone,
      caption: request.caption,
    },
    idempotencyKey,
  };
}

export async function dispatchApprovedPublication(request: PublicationDispatchRequest): Promise<PublicationDispatchReceipt> {
  const manifest = await readApprovedPublicationManifest();
  assertPublicationManifest(manifest);

  const item = manifest.items.find((entry) => entry.id === request.itemId);
  if (!item) throw new Error(`Item aprovado nao encontrado no manifesto publicavel: ${request.itemId}`);
  if (!request.platforms.length) throw new Error("Selecione ao menos uma plataforma para agendamento.");
  if (!request.scheduledAt) throw new Error("Informe data e horario de agendamento.");

  const idempotencyKey = publicationDispatchIdempotencyKey(request, item);
  const agendadoParaUtc = publicationScheduledAtUtc(request.scheduledAt, request.timezone);
  const existingReceipt = await readPublicationReceipt(request.itemId);
  if (existingReceipt?.idempotencyKey === idempotencyKey && existingReceipt.status !== "failed") return existingReceipt;

  const payload = publicationDispatchPayload(manifest, item, request, idempotencyKey);

  await mkdir(outboxRoot(), { recursive: true });
  await mkdir(receiptsRoot(), { recursive: true });
  const payloadPath = path.join(outboxRoot(), `${request.itemId}.json`);
  await writeFile(payloadPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

  const now = new Date().toISOString();
  const endpoint = process.env.SOCIAL_CONTENT_WEBHOOK_URL?.trim();
  const receipt: PublicationDispatchReceipt = {
    id: `${request.itemId}-${idempotencyKey.slice(0, 12)}`,
    itemId: request.itemId,
    status: endpoint ? "sent" : "queued",
    provider: endpoint ? "social-content-ai" : "local-outbox",
    idempotencyKey,
    scheduledAt: agendadoParaUtc,
    timezone: request.timezone,
    platforms: request.platforms,
    caption: request.caption,
    manifestPath: "producao/aprovados/manifest.json",
    payloadPath: path.relative(productionRoot(), payloadPath).split(path.sep).join("/"),
    createdAt: existingReceipt?.createdAt ?? now,
    updatedAt: now,
  };

  const baseDosPosts = endpoint ? publicationPostsBase(endpoint) : null;
  const postExistente = existingReceipt?.externalPostId;
  // Mudar a legenda de um item ja enviado gera outra chave. Criar um segundo post agendaria
  // a mesma pauta duas vezes, entao o despacho edita o post que ja existe no agendador.
  const editaPostExistente = Boolean(baseDosPosts && postExistente && existingReceipt?.idempotencyKey !== idempotencyKey);

  if (endpoint) {
    try {
      if (editaPostExistente && baseDosPosts && postExistente) {
        const response = await fetch(`${baseDosPosts}${postExistente}`, {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            ...(process.env.SOCIAL_CONTENT_API_KEY ? { authorization: `Bearer ${process.env.SOCIAL_CONTENT_API_KEY}` } : {}),
          },
          body: JSON.stringify({ caption: request.caption, scheduled_at: agendadoParaUtc }),
        });
        if (!response.ok) throw new Error(`Social Content respondeu ${response.status} ao editar o post ja enviado`);
        receipt.externalPostId = postExistente;
        receipt.externalStatusUrl = `/api/v1/posts/${postExistente}`;
      } else {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "idempotency-key": idempotencyKey,
            ...(process.env.SOCIAL_CONTENT_API_KEY ? { authorization: `Bearer ${process.env.SOCIAL_CONTENT_API_KEY}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(`Social Content respondeu ${response.status}`);
        const data = await response.json().catch(() => ({})) as SocialContentResponse;
        Object.assign(receipt, readSchedulerResponse(data));
      }
    } catch (error) {
      receipt.status = "failed";
      receipt.failureReason = error instanceof Error ? error.message : String(error);
    }
  }

  await writeFile(path.join(receiptsRoot(), `${request.itemId}.json`), JSON.stringify(receipt, null, 2) + "\n", "utf8");
  return receipt;
}



