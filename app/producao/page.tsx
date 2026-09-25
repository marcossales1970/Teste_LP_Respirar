import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createHeyGenVideo, getHeyGenConfig, maskIdentifier, missingHeyGenConfig, runHeyGenRenderPreflight } from "../../lib/heygen";
import { approveContextPack, type CalendarItem, type ContextPack, type ProductionMode, writeContextPack } from "../../lib/production/context-pack";
import { lintScriptHealth } from "../../lib/production/health-lint";
import { assertHeyGenGate } from "../../lib/production/render-gate";
import { updateEditorialProductionMode, updateEditorialStatus } from "../../lib/production/editorial-queue";
import { approvedRenderStepLabel, effectiveProductionMode, isFacelessMode, productionModeSourceText, recommendedProductionModeForType, renderStageLabel } from "../../lib/production/production-mode-strategy";
import { applyManualScriptChanges, approveScriptPack, requestScriptChanges, type ScriptPack, writeScriptPack } from "../../lib/production/script-pack";
import { readRenderJob, readRenderPreflight, renderIdempotencyKey, writeRenderJob, writeRenderPreflight } from "../../lib/production/render-job";
import { assertActiveAvatarId, getProductionTarget, rotationOrder } from "../../lib/production/target-catalog";
import { generateAgnesAssetsForScript, getAgnesConfig, missingAgnesConfig, readAgnesAssetJob } from "../../lib/production/agnes-assets";
import { defaultPublicationScheduleLocalValue, dispatchApprovedPublication, publicationCaptionFor, readPublicationReceipt, type PublicationDispatchReceipt, type PublicationPlatform } from "../../lib/production/publication-dispatch";
import { listPublicationReceipts, publicationState, syncPublicationStatuses, type PublicationState } from "../../lib/production/publication-status";
import { activeBrandId, brandPaths, getBrandCatalog, listBrandProjects, setActiveBrand } from "../../lib/production/brand-profile";
import { ContextPackCard } from "../../components/production/ContextPackCard";
import { ScriptReviewCard } from "../../components/production/ScriptReviewCard";
import { PublicationCard } from "../../components/production/PublicationCard";
import { PublicationCalendar } from "../../components/production/PublicationCalendar";
import { AssetReviewChecklist } from "../../components/production/AssetReviewChecklist";
import { isAssetReviewComplete, readAssetReview, writeAssetReview } from "../../lib/production/asset-review";
import { moveCalendarItem, undoLastCalendarMove } from "../../lib/production/calendar-mutation";

type Calendar = {
  campaign: string;
  batch_size: number;
  distribution: Record<string, number>;
  items: CalendarItem[];
};

type ApprovedManifest = {
  items?: Array<{
    id: string;
    title: string;
    selectedImage?: string | null;
    video?: string | null;
    qaNotes?: string[];
  }>;
};

const contentRoot = () => brandPaths().contentRoot;
const productionRoot = () => brandPaths().productionRoot;
const contextPackRoot = () => path.join(productionRoot(), "context-packs");
const scriptRoot = () => path.join(productionRoot(), "roteiros");

function readJson<T>(filePath: string, fallback: T): T {
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function excerptBaseFile(fileName: string) {
  const filePath = path.join(contentRoot(), fileName);
  if (!existsSync(filePath)) return "Arquivo de base nao encontrado.";

  return readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .slice(0, 4)
    .join(" ");
}

const productionModeOptions: Array<{ value: ProductionMode; label: string; help: string }> = [
  { value: "avatar", label: "Avatar Cássia", help: "HeyGen com apresentadora" },
  { value: "agnes_video", label: "Vídeo Agnes", help: "Cena gerada por Agnes" },
  { value: "agnes_animation", label: "Animação Agnes", help: "Movimento conceitual" },
  { value: "static_carousel", label: "Carrossel estático", help: "Imagens e legenda" },
];

function productionModeLabel(mode: ProductionMode | undefined) {
  return productionModeOptions.find((option) => option.value === (mode ?? "avatar"))?.label ?? "Avatar Cássia";
}
const statusNames: Record<string, string> = {
  planned: "Planejada",
  context_ready: "Context Pack pronto",
  script_ready: "Roteiro pronto",
  approved: "Aprovada",
  render_preflight_passed: "Preflight aprovado",
  render_submitted: "Em render",
  render_processing: "Renderizando",
  render_completed: "Render concluído",
  human_qa: "Em revisão final",
  packaged: "Pacotada",
  scheduled: "Agendada",
  published: "Publicada",
  blocked: "Bloqueada",
};

function statusLabel(item: CalendarItem) {
  return statusNames[item.status] ?? item.status;
}

function typeName(type: CalendarItem["type"]) {
  const names = { alc: "Alcance", aut: "Autoridade", pro: "Promocional" };
  return names[type];
}

function requiresManualAction(item: CalendarItem) {
  return !["render_submitted", "render_processing", "scheduled", "published"].includes(item.status);
}

function nextGate(item: CalendarItem) {
  const script = item ? readScriptStatus(item.id) : null;
  if (script?.status === "approved") return approvedRenderStepLabel(effectiveProductionMode(item));
  if (script) return "Revisão humana do roteiro";
  if (existsSync(path.join(contextPackRoot(), `${item.id}.json`))) return "Aprovar Context Pack e gerar roteiro";
  if (item.status === "planned") return "Gerar Context Pack";
  if (item.status === "context_ready") return "Gerar roteiro no dashboard";
  if (item.status === "script_ready") return "Revisão humana";
  if (item.status === "approved") return approvedRenderStepLabel(effectiveProductionMode(item));
  return "Revisar status";
}

function readScriptStatus(itemId: string) {
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) return null;
  return readJson<ScriptPack>(scriptPath, {} as ScriptPack);
}

function workflowStage(selected: CalendarItem | undefined, hasContextPack: boolean, script: ScriptPack | null) {
  if (!selected) return 0;
  if (script?.status === "approved") return 4;
  if (script) return 3;
  if (hasContextPack) return 2;
  return 1;
}

function hasCompletedAgnesAssets(script: ScriptPack | null, agnesJob: Awaited<ReturnType<typeof readAgnesAssetJob>>) {
  return Boolean(
    script
      && agnesJob?.status === "completed"
      && agnesJob.revision === script.revision
      && agnesJob.assets.length >= script.scenes.length,
  );
}

async function selectBrand(formData: FormData) {
  "use server";

  setActiveBrand(String(formData.get("brand") ?? ""));
  revalidatePath("/producao");
  redirect("/producao");
}

async function updateProductionMode(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const mode = String(formData.get("productionMode") ?? "avatar") as ProductionMode;
  if (!productionModeOptions.some((option) => option.value === mode)) throw new Error(`Modo de produção invalido: ${mode}`);

  await updateEditorialProductionMode(itemId, mode);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&production=mode-updated`);
}
async function generateContextPack(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const calendar = readJson<Calendar>(path.join(contentRoot(), "13-calendario-lancamento-30-dias.json"), {
    campaign: "lancamento-metodo3r-30-dias",
    batch_size: 14,
    distribution: { alc: 0, aut: 0, pro: 0, total: 0 },
    items: [],
  });
  const itemIndex = calendar.items.findIndex((entry) => entry.id === itemId);
  const item = calendar.items[itemIndex];

  if (!item) throw new Error(`Item de calendario nao encontrado: ${itemId}`);

  await writeContextPack(item, itemIndex);
  await updateEditorialStatus(itemId, "context_ready");
  revalidatePath("/producao");
  redirect(`/producao?item=${item.id}&context=generated`);
}

async function approveAndGenerateScript(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const contextPackPath = path.join(contextPackRoot(), `${itemId}.json`);
  if (!existsSync(contextPackPath)) throw new Error(`Context Pack nao encontrado: ${itemId}`);

  const approvedPack = await approveContextPack(contextPackPath);
  await writeScriptPack(approvedPack);
  await updateEditorialStatus(itemId, "script_ready");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&script=generated`);
}

async function runRenderPreflightForScript(script: ScriptPack) {
  const config = getHeyGenConfig();
  const avatarId = script.avatarId ?? config.avatarId;
  assertActiveAvatarId(avatarId);
  const preflight = await runHeyGenRenderPreflight({ avatarId, config });
  await writeRenderPreflight(script, preflight);
  return preflight;
}

async function approveScript(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);

  const approvedScript = await approveScriptPack(scriptPath);
  const calendar = readJson<Calendar>(path.join(contentRoot(), "13-calendario-lancamento-30-dias.json"), { campaign: "", batch_size: 0, distribution: {}, items: [] });
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item de calendario nao encontrado: ${itemId}`);
  const mode = effectiveProductionMode(item);
  const preflight = isFacelessMode(mode) ? null : await runRenderPreflightForScript(approvedScript);
  if (preflight?.ok) await updateEditorialStatus(itemId, "render_preflight_passed");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&render=${preflight?.ok ? "preflight-passed" : preflight ? "preflight-blocked" : "pipeline-ready"}`);
}

async function runHeyGenPreflight(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);

  const script = readJson<ScriptPack>(scriptPath, {} as ScriptPack);
  if (script.status !== "approved") throw new Error(`Roteiro ainda nao aprovado: ${itemId}`);

  const preflight = await runRenderPreflightForScript(script);
  if (preflight.ok) await updateEditorialStatus(itemId, "render_preflight_passed");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&render=${preflight?.ok ? "preflight-passed" : preflight ? "preflight-blocked" : "pipeline-ready"}`);
}
async function submitHeyGenForScript(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);
  const script = readJson<ScriptPack>(scriptPath, {} as ScriptPack);
  if (script.status !== "approved") throw new Error(`Roteiro ainda nao aprovado: ${itemId}`);
  const existingRender = await readRenderJob(itemId);
  if (existingRender && existingRender.status !== "failed") throw new Error(`Render ja enviado: ${itemId}`);
  const calendar = readJson<Calendar>(path.join(contentRoot(), "13-calendario-lancamento-30-dias.json"), {
    campaign: "", batch_size: 0, distribution: {}, items: [],
  });
  const item = calendar.items.find((entry) => entry.id === itemId);
  assertHeyGenGate({
    type: item?.type ?? script.type,
    productionMode: item?.production_mode,
    productionModeSource: item?.production_mode_source,
    productionModeLocked: item?.production_mode_locked,
    scriptStructureKind: script.structureKind,
  });
  const health = lintScriptHealth(script);
  if (!health.ok) throw new Error(`Health lint bloqueou ${itemId}: ${health.findings.map((finding) => finding.message).join("; ")}`);
  const config = getHeyGenConfig();
  const avatarId = script.avatarId ?? config.avatarId;
  assertActiveAvatarId(avatarId);
  const preflight = await readRenderPreflight(itemId);
  if (!preflight || preflight.status !== "passed" || preflight.revision !== script.revision || preflight.avatarId !== avatarId) throw new Error(`Preflight HeyGen ainda nao aprovado: ${itemId}`);
  const render = await createHeyGenVideo({ title: `Metodo 3R - ${script.id} - v${script.revision}`, script: script.fullText, config: { ...config, avatarId } });
  await writeRenderJob(script, render.videoId, renderIdempotencyKey(script));
  await updateEditorialStatus(itemId, "render_submitted");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&render=submitted`);
}
async function generateAgnesAssets(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const calendar = readJson<Calendar>(path.join(contentRoot(), "13-calendario-lancamento-30-dias.json"), { campaign: "", batch_size: 0, distribution: {}, items: [] });
  const item = calendar.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Item de calendario nao encontrado: ${itemId}`);
  const mode = effectiveProductionMode(item);
  if (mode !== "agnes_video" && mode !== "agnes_animation") throw new Error(`O pipeline Agnes nao atende o modo selecionado: ${mode}`);
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);

  const script = readJson<ScriptPack>(scriptPath, {} as ScriptPack);
  const existingJob = await readAgnesAssetJob(itemId);
  const review = await readAssetReview(itemId);
  if (hasCompletedAgnesAssets(script, existingJob) && review?.status !== "changes_requested") {
    revalidatePath("/producao");
    redirect(`/producao?item=${itemId}&agnes=already-generated`);
  }

  await generateAgnesAssetsForScript(scriptPath, review?.status === "changes_requested" ? review.notes : "");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&agnes=generated`);
}

async function rescheduleItem(formData: FormData) {
  "use server";
  const itemId = String(formData.get("itemId") ?? "");
  const day = Number(formData.get("day"));
  const slot = Number(formData.get("slot"));
  await moveCalendarItem(itemId, day, slot);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&calendar=moved`);
}

async function undoCalendarMove(formData: FormData) {
  "use server";
  const itemId = String(formData.get("itemId") ?? "");
  await undoLastCalendarMove(itemId);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&calendar=undo`);
}

async function requestAssetRegeneration(formData: FormData) {
  "use server";
  const itemId = String(formData.get("itemId") ?? "");
  const reviewer = String(formData.get("reviewer") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (!itemId || !reviewer || !notes) throw new Error("Informe seu nome e o feedback para a nova geração.");
  const current = await readAssetReview(itemId);
  await writeAssetReview({
    itemId,
    reviewer,
    reviewedAt: new Date().toISOString(),
    checks: current?.checks ?? { allScenesReviewed: false, noTextArtifacts: false, visualContinuity: false, scriptAlignment: false, claimsSafe: false },
    notes,
    status: "changes_requested",
  });
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&review=changes-requested`);
}
async function saveAssetReview(formData: FormData) {
  "use server";
  const itemId = String(formData.get("itemId") ?? "");
  const reviewer = String(formData.get("reviewer") ?? "").trim();
  const checks = { allScenesReviewed: formData.get("allScenesReviewed") === "on", noTextArtifacts: formData.get("noTextArtifacts") === "on", visualContinuity: formData.get("visualContinuity") === "on", scriptAlignment: formData.get("scriptAlignment") === "on", claimsSafe: formData.get("claimsSafe") === "on" };
  if (!itemId || !reviewer || !Object.values(checks).every(Boolean)) throw new Error("Complete o checklist e informe seu nome.");
  await writeAssetReview({ itemId, reviewer, reviewedAt: new Date().toISOString(), checks, notes: String(formData.get("notes") ?? "").trim(), status: "approved" });
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&review=approved`);
}

async function sendToPublicationScheduler(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scheduledAt = String(formData.get("scheduledAt") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "America/Sao_Paulo").trim() || "America/Sao_Paulo";
  const caption = String(formData.get("caption") ?? "").trim();
  const platforms = formData.getAll("platforms").map((platform) => String(platform)).filter(Boolean) as PublicationPlatform[];
  const assetReview = await readAssetReview(itemId);
  if (!isAssetReviewComplete(assetReview)) throw new Error("A revisão humana dos assets precisa ser aprovada antes da publicação.");

  const receipt = await dispatchApprovedPublication({ itemId, scheduledAt, timezone, caption, platforms });
  if (receipt.status !== "failed") await updateEditorialStatus(itemId, "scheduled");

  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&publication=${receipt.status}`);
}
async function sincronizarPublicacao() {
  "use server";

  let resultado: string;
  try {
    const relatorio = await syncPublicationStatuses();
    resultado = `ok:${relatorio.recibosLidos}:${relatorio.publicados}`;
  } catch (error) {
    // Um agendador fora do ar nao pode derrubar a pagina inteira: a falha vira aviso.
    resultado = `erro:${error instanceof Error ? error.message : String(error)}`;
  }

  revalidatePath("/producao");
  redirect(`/producao?sync=${encodeURIComponent(resultado)}`);
}
async function requestChanges(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);
  if (!note) throw new Error("Descreva o ajuste necessario antes de solicitar revisao.");

  await requestScriptChanges(scriptPath, note);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&script=changes-requested`);
}

async function saveManualScriptRevision(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);
  const script = readJson<ScriptPack>(scriptPath, {} as ScriptPack);
  const edits = script.scenes.map((scene) => ({
    order: scene.order,
    text: String(formData.get(`sceneText-${scene.order}`) ?? ""),
    direction: String(formData.get(`sceneDirection-${scene.order}`) ?? ""),
  }));

  await applyManualScriptChanges(scriptPath, edits);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&script=manual-revision-saved`);
}

const ROTULO_PUBLICACAO: Record<PublicationState, string> = {
  publicado: "Publicado",
  agendado: "Agendado",
  falhou: "Falhou",
  na_fila: "Na fila local",
  sem_envio: "Sem envio",
};

/**
 * Mostra o instante agendado no fuso escolhido para aquele envio.
 *
 * O recibo guarda o instante em UTC, porque e isso que o agendador recebe; quem le precisa
 * ver a hora local escolhida no formulario. Recibos gravados antes da conversao para UTC
 * guardam hora de parede sem fuso: ela ja esta no fuso do envio, entao e mostrada como esta,
 * em vez de ser lida como instante absoluto no fuso de quem renderiza a pagina.
 * @param recibo recibo do despacho
 * @returns data e hora locais, como `23/10 09:00`
 */
function formatarAgendamento(recibo: PublicationDispatchReceipt): string {
  const valor = String(recibo.scheduledAt ?? "");
  const partes = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valor);
  if (partes && !/(?:Z|[+-]\d{2}:?\d{2})$/.test(valor)) return `${partes[3]}/${partes[2]} ${partes[4]}:${partes[5]}`;
  const quando = new Date(valor);
  if (Number.isNaN(quando.getTime())) return valor;
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: recibo.timezone || "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(quando);
}

/**
 * Data local do agendamento, no formato `AAAA-MM-DD`, para agrupar no calendario.
 *
 * Recibo antigo guarda hora de parede sem fuso: a data ja esta escrita nele e nao deve ser
 * reinterpretada no fuso de quem renderiza a pagina.
 * @param recibo recibo do despacho
 * @returns a data local do agendamento
 */
function diaDoRecibo(recibo: PublicationDispatchReceipt): string {
  const valor = String(recibo.scheduledAt ?? "");
  if (!/(?:Z|[+-]\d{2}:?\d{2})$/.test(valor)) return valor.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: recibo.timezone || "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(valor));
}

/**
 * Hora local do agendamento, para a lista que abre sobre o dia no calendario.
 * @param recibo recibo do despacho
 * @returns a hora local em `HH:MM`
 */
function horaDoRecibo(recibo: PublicationDispatchReceipt): string {
  const valor = String(recibo.scheduledAt ?? "");
  const semFuso = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valor);
  if (semFuso && !/(?:Z|[+-]\d{2}:?\d{2})$/.test(valor)) return `${semFuso[4]}:${semFuso[5]}`;
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: recibo.timezone || "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(valor));
}

/**
 * Mes corrente no fuso da operacao, usado quando o calendario abre sem mes escolhido.
 * @returns o mes em `AAAA-MM`
 */
function mesCorrente(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
}

export const metadata = { title: "Forja - Central de Produção" };

export default async function ProductionDashboard({
  searchParams,
}: {
  searchParams?: Promise<{ item?: string; tipo?: string; acao?: string; sync?: string; publicacao?: string; mes?: string }>;
}) {
  const params = await searchParams;
  // O botao de sincronizar volta por parametro: sem isso o operador nao sabe se rodou.
  const syncPedido = params?.sync ? String(params.sync) : null;
  const syncAviso = syncPedido
    ? syncPedido.startsWith("ok:")
      ? { falhou: false, detalhe: `Recibos conferidos: ${syncPedido.split(":")[1] ?? "0"} · publicados nesta rodada: ${syncPedido.split(":")[2] ?? "0"}` }
      : { falhou: true, detalhe: syncPedido.slice("erro:".length) }
    : null;
  const brandId = activeBrandId();
  const brand = getBrandCatalog(brandId).profile;
  const projects = listBrandProjects();
  const calendar = readJson<Calendar>(path.join(contentRoot(), "13-calendario-lancamento-30-dias.json"), {
    campaign: "lancamento-metodo3r-30-dias",
    batch_size: 14,
    distribution: { alc: 0, aut: 0, pro: 0, total: 0 },
    items: [],
  });
  const approved = readJson<ApprovedManifest>(path.join(productionRoot(), "aprovados", "manifest.json"), {});
  const filtroTipo = params?.tipo ?? "todos";
  const filtroAcao = params?.acao === "requerida" ? "requerida" : "todas";
  const fila = calendar.items.filter((item) => (filtroTipo === "todos" || item.type === filtroTipo) && (filtroAcao === "todas" || requiresManualAction(item)));
  const filaFilterHref = (tipo: string, acao: "todas" | "requerida") => {
    const query = new URLSearchParams();
    if (tipo !== "todos") query.set("tipo", tipo);
    if (acao === "requerida") query.set("acao", acao);
    const search = query.toString();
    return `/producao${search ? `?${search}` : ""}`;
  };
  const selected = fila.find((item) => item.id === params?.item) ?? fila[0] ?? calendar.items[0];
  const panorama = [
    { rotulo: "Planejadas", valor: calendar.items.filter((item) => item.status === "planned").length },
    { rotulo: "Com Context Pack", valor: calendar.items.filter((item) => item.status === "context_ready").length },
    { rotulo: "Com roteiro", valor: calendar.items.filter((item) => item.status === "script_ready").length },
    { rotulo: "Em render", valor: calendar.items.filter((item) => item.status.startsWith("render")).length },
    { rotulo: "Agendadas", valor: calendar.items.filter((item) => item.status === "scheduled" || item.status === "published").length },
  ];
  const reciboPorItem = new Map(listPublicationReceipts().map((recibo) => [recibo.itemId, recibo]));
  const itensDoCalendario = calendar.items.map((item) => {
    const recibo = reciboPorItem.get(item.id);
    const estadoPublicacao = publicationState(recibo ?? null);
    return {
      ...item,
      status: estadoPublicacao === "publicado" ? "published" : item.status,
      publicationDate: recibo?.publishedAt ?? recibo?.scheduledAt ?? defaultPublicationScheduleLocalValue(item),
    };
  });
  const recibos = [...reciboPorItem.values()];
  const resumoPublicacao = {
    publicados: recibos.filter((recibo) => publicationState(recibo) === "publicado").length,
    agendados: recibos.filter((recibo) => publicationState(recibo) === "agendado").length,
    falhas: recibos.filter((recibo) => publicationState(recibo) === "falhou").length,
    semEnvio: calendar.items.filter((item) => !reciboPorItem.has(item.id)).length,
  };
  const modoPublicacao = params?.publicacao === "calendario" ? "calendario" : "lista";
  const mesPublicacao = /^\d{4}-\d{2}$/.test(String(params?.mes ?? "")) ? String(params?.mes) : mesCorrente();
  const porDia = new Map<string, PublicationDispatchReceipt[]>();
  for (const recibo of [...recibos].sort((a, b) => horaDoRecibo(a).localeCompare(horaDoRecibo(b)))) {
    const dia = diaDoRecibo(recibo);
    porDia.set(dia, [...(porDia.get(dia) ?? []), recibo]);
  }
  const [anoPublicacao, mesNumero] = mesPublicacao.split("-").map(Number);
  const diasNoMes = new Date(Date.UTC(anoPublicacao, mesNumero, 0)).getUTCDate();
  const diasVaziosAntes = (new Date(Date.UTC(anoPublicacao, mesNumero - 1, 1)).getUTCDay() + 6) % 7;
  const celulasDoMes: Array<number | null> = [
    ...Array.from({ length: diasVaziosAntes }, () => null),
    ...Array.from({ length: diasNoMes }, (_, indice) => indice + 1),
  ];
  const hojeLocal = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const mesDeslocado = (delta: number) => {
    const base = new Date(Date.UTC(anoPublicacao, mesNumero - 1 + delta, 1));
    return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const rotuloDoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(anoPublicacao, mesNumero - 1, 1)));
  const approvedPilot = approved.items?.find((entry) => entry.id === selected?.id);
  const publicationReceipt = selected ? await readPublicationReceipt(selected.id) : null;
  const heygenConfig = getHeyGenConfig();
  const missingHeyGen = missingHeyGenConfig(heygenConfig);
  const agnesConfig = getAgnesConfig();
  const missingAgnes = missingAgnesConfig(agnesConfig);
  const selectedContextPackPath = selected ? path.join(contextPackRoot(), `${selected.id}.json`) : "";
  const hasContextPack = Boolean(selected && existsSync(selectedContextPackPath));
  const selectedContextPack = hasContextPack ? readJson<ContextPack>(selectedContextPackPath, {} as ContextPack) : null;
  const selectedScript = selected ? readScriptStatus(selected.id) : null;
  const renderJob = selected ? await readRenderJob(selected.id) : null;
  const renderPreflight = selected ? await readRenderPreflight(selected.id) : null;
  const agnesJob = selected ? await readAgnesAssetJob(selected.id) : null;
  const assetReview = selected ? await readAssetReview(selected.id) : null;
  const assetReviewComplete = isAssetReviewComplete(assetReview);
  const completedAgnesAssets = hasCompletedAgnesAssets(selectedScript, agnesJob);
  const selectedTarget = selected ? getProductionTarget(selected.target) : null;
  const selectedMode = selected ? effectiveProductionMode(selected) : "avatar";
  const formatoSemApresentador = isFacelessMode(selectedMode);
  const selectedModeStrategy = selected ? recommendedProductionModeForType(selected.type) : null;
  const currentStage = workflowStage(selected, hasContextPack, selectedScript);
  const rotuloDe = (concluida: boolean, atual: boolean) => (concluida ? "Concluída" : atual ? "Atual" : "Pendente");
  const etapaDoRoteiro = selectedScript?.status === "approved";
  const etapaDoRender = Boolean(renderJob);
  const etapaDosAssets = completedAgnesAssets;
  const etapaDaPublicacao = Boolean(publicationReceipt);
  const workflowStages = [
    { label: "Pauta", anchor: "fila" },
    { label: "Context Pack", anchor: "context-pack" },
    { label: "Roteiro", anchor: "roteiro" },
    { label: renderStageLabel(selectedMode), anchor: "heygen" },
    { label: "Pacote final", anchor: "publicacao" },
  ];

  return (
    <main className="ops-shell">
      <header className="ops-topbar">
        <Link href="/" className="ops-brand" aria-label="Forja System - início">
          <span className="ops-brand-mark" aria-hidden="true">FS</span>
          <span>Forja System<small>Estúdio de conteúdo</small></span>
        </Link>
        <nav aria-label="Fluxo de producao">
          <a className="is-current" href="#fila"><span aria-hidden="true">01</span>Produção</a>
          <a href="#context-pack"><span aria-hidden="true">02</span>Context Pack</a>
          <a href="#roteiro"><span aria-hidden="true">03</span>Roteiro</a>
          <a href="#publicacao"><span aria-hidden="true">04</span>Publicação</a>
        </nav>
        <form className="ops-project" action={selectBrand}>
          <label htmlFor="brand">Projeto</label>
          <select id="brand" name="brand" defaultValue={brandId}>
            {projects.map((projeto) => (
              <option key={projeto.id} value={projeto.id}>{projeto.name}</option>
            ))}
          </select>
          <button type="submit">Trocar projeto</button>
        </form>
        <div className="ops-system-state">
          <span aria-hidden="true" />
          Fluxo local ativo
        </div>
      </header>

      <section className="ops-hero">
        <div>
          <h1>Forja - Central de Produção</h1>
          <p>
            Escolha uma pauta e acompanhe cada etapa até a publicação.
          </p>
        </div>
        <div className="ops-status-panel" aria-label="Panorama da fila">
          {panorama.map((linha) => (
            <div key={linha.rotulo}><small>{linha.rotulo}</small><span>{linha.valor}</span></div>
          ))}
        </div>
      </section>

      <section className="ops-card" id="publicacoes">
        <div className="ops-section-head">
          <div>
            <h2>Publicação</h2>
            <p>O que já saiu, o que está agendado e o que falhou â€” sem abrir o Social Content AI.</p>
          </div>
          <div className="ops-publication-tools">
            <nav className="ops-filters" aria-label="Modo de visualização">
              <Link href="/producao?publicacao=lista" className={modoPublicacao === "lista" ? "is-active" : ""}>Lista</Link>
              <Link
                href={`/producao?publicacao=calendario&mes=${mesPublicacao}`}
                className={modoPublicacao === "calendario" ? "is-active" : ""}
              >
                Calendário
              </Link>
            </nav>
            <form action={sincronizarPublicacao}>
              <button className="ops-button-secondary" type="submit">Sincronizar agora</button>
            </form>
          </div>
        </div>

        {syncAviso ? (
          <div className={syncAviso.falhou ? "ops-action-bar ops-action-danger" : "ops-action-bar ops-action-success"}>
            <strong>{syncAviso.falhou ? "Não foi possível sincronizar." : "Status sincronizado com o agendador."}</strong>
            <small>{syncAviso.detalhe}</small>
          </div>
        ) : null}

        <div className="ops-status-panel" aria-label="Resumo da publicação">
          <div><small>Publicados</small><span>{resumoPublicacao.publicados}</span></div>
          <div><small>Agendados</small><span>{resumoPublicacao.agendados}</span></div>
          <div><small>Falhas</small><span>{resumoPublicacao.falhas}</span></div>
          <div><small>Sem envio</small><span>{resumoPublicacao.semEnvio}</span></div>
        </div>

        {modoPublicacao === "calendario" ? (
          <div className="ops-calendar">
            <div className="ops-calendar-bar">
              <Link href={`/producao?publicacao=calendario&mes=${mesDeslocado(-1)}`} aria-label="Mês anterior">â€¹</Link>
              <strong>{rotuloDoMes}</strong>
              <Link href={`/producao?publicacao=calendario&mes=${mesDeslocado(1)}`} aria-label="Próximo mês">â€º</Link>
            </div>
            <div className="ops-calendar-week">
              {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((nome) => <span key={nome}>{nome}</span>)}
            </div>
            <div className="ops-calendar-grid">
              {celulasDoMes.map((dia, indice) => {
                if (dia === null) return <div key={`vazio-${indice}`} className="ops-day is-empty" aria-hidden="true" />;
                const chave = `${mesPublicacao}-${String(dia).padStart(2, "0")}`;
                const doDia = porDia.get(chave) ?? [];
                return (
                  <div key={chave} className={`ops-day${doDia.length ? " has-items" : ""}${chave === hojeLocal ? " is-today" : ""}`}>
                    <span className="ops-day-number">{dia}</span>
                    {doDia.length ? (
                      <>
                        <span className="ops-day-marks" aria-hidden="true">
                          {doDia.map((recibo) => <i key={recibo.itemId} className={`ops-state-${publicationState(recibo)}`} />)}
                        </span>
                        <div className="ops-day-items">
                          <strong>{dia} · {rotuloDoMes}</strong>
                          {doDia.map((recibo) => {
                            const item = calendar.items.find((entrada) => entrada.id === recibo.itemId);
                            return (
                              <Link key={recibo.itemId} href={`/producao?item=${recibo.itemId}`}>
                                <span>{horaDoRecibo(recibo)} · {item?.pauta ?? recibo.itemId}</span>
                                <small>{ROTULO_PUBLICACAO[publicationState(recibo)]} · {recibo.platforms.join(", ")}</small>
                              </Link>
                            );
                          })}
                        </div>
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="ops-calendar-foot">
              Passe o mouse sobre um dia com ponto para abrir os itens daquele dia.
            </p>
          </div>
        ) : recibos.length ? (
          <div className="ops-list">
            {recibos.map((recibo) => {
              const item = calendar.items.find((entrada) => entrada.id === recibo.itemId);
              return (
                <Link
                  key={recibo.itemId}
                  href={`/producao?item=${recibo.itemId}`}
                  className={`ops-row${selected?.id === recibo.itemId ? " is-active" : ""}`}
                >
                  <span className="ops-row-index">{formatarAgendamento(recibo)}</span>
                  <strong>{item?.pauta ?? recibo.itemId}</strong>
                  <small>
                    <b>{ROTULO_PUBLICACAO[publicationState(recibo)]}</b>
                    {item ? ` · ${typeName(item.type)}` : ""}
                    {` · ${recibo.platforms.join(", ")}`}
                    {recibo.externalPostId ? ` · ${recibo.externalPostId.slice(0, 8)}` : ""}
                    {recibo.failureReason ? ` · ${recibo.failureReason}` : ""}
                  </small>
                </Link>
              );
            })}
          </div>
        ) : (
          <p>Nenhum item enviado ao agendador ainda. Aprove um item no fluxo e envie pela etapa final.</p>
        )}
      </section>

      <section className="ops-grid" id="fila">
        <PublicationCalendar items={itensDoCalendario} action={rescheduleItem} undoAction={undoCalendarMove} />
        <aside className="ops-queue" aria-label="Fila editorial">
          <div className="ops-section-head">
            <div><h2>Fila editorial</h2><p>{filtroTipo === "todos" ? "Todos os itens" : `Somente ${typeName(filtroTipo as CalendarItem["type"])}`}</p></div>
            <span>{fila.length}</span>
          </div>
          <nav className="ops-filters" aria-label="Filtrar a fila">
            <Link href={filaFilterHref(filtroTipo, filtroAcao === "requerida" ? "todas" : "requerida")} className={filtroAcao === "requerida" ? "is-active ops-filter-attention" : "ops-filter-attention"}>Requer ação</Link>
            <Link href={filaFilterHref("todos", "todas")} className={filtroTipo === "todos" && filtroAcao === "todas" ? "is-active" : ""}>Todos</Link>
            {(["alc", "aut", "pro"] as const).map((tipo) => (
              <Link key={tipo} href={filaFilterHref(filtroTipo === tipo ? "todos" : tipo, filtroAcao)} className={filtroTipo === tipo ? "is-active" : ""}>
                {typeName(tipo)}
              </Link>
            ))}
          </nav>
          <div className="ops-list">
            {fila.map((item) => {
              return (
                <Link
                  key={item.id}
                  href={`/producao?item=${item.id}${filtroTipo !== "todos" ? `&tipo=${filtroTipo}` : ""}${filtroAcao === "requerida" ? "&acao=requerida" : ""}`}
                  className={`ops-row${selected?.id === item.id ? " is-active" : ""}`}
                >
                  <span className="ops-row-index">D{String(item.day).padStart(2, "0")} · V{item.slot}</span>
                  <strong>{item.pauta}</strong>
                  <small><b>{typeName(item.type)}</b>{statusLabel(item)}{item.day <= Math.ceil(calendar.batch_size / 2) ? " · lote 1" : ""}</small>
                </Link>
              );
            })}
          </div>
        </aside>

        {selected ? (
          <section className="ops-workspace">
            <div className="ops-card ops-next" aria-label="Próxima ação">
              <div className="ops-section-head">
                <h2>Próxima ação</h2>
                <span>etapa {currentStage} de {workflowStages.length}</span>
              </div>
              <p className="ops-next-gate">{nextGate(selected)}</p>
              <a className="ops-next-link" href={`#${workflowStages[currentStage - 1]?.anchor ?? "fila"}`}>Ir para a etapa</a>
            </div>

            <section className="ops-card ops-progress" aria-label="Progresso do item">
              <div className="ops-section-head">
                <h2>Progresso do item</h2>
                <span>etapa {currentStage} de {workflowStages.length}</span>
              </div>
              <ol className="ops-steps">
                {workflowStages.map((stage, index) => {
                  const stepNumber = index + 1;
                  const state = stepNumber < currentStage ? "is-done" : stepNumber === currentStage ? "is-current" : "";
                  return (
                    <li key={stage.label} className={state}>
                      <a href={`#${stage.anchor}`}>
                        <span>{stepNumber}</span>
                        <strong>{stage.label}</strong>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </section>
            <div className="ops-card ops-selected">
              <div>
                <p className="ops-kicker">{selected.target}</p>
                <h2>{selected.pauta}</h2>
                <p>{selected.objetivo}</p>
              </div>
              <dl className="ops-meta">
                <div><dt>Tipo</dt><dd>{typeName(selected.type)}</dd></div>
                <div>
                  <dt>Modo</dt>
                  <dd>
                    {productionModeLabel(selectedMode)}
                    <small className="ops-mode-note">{productionModeSourceText(selected)}</small>
                  </dd>
                </div>
                <div><dt>CTA</dt><dd>{selected.cta}</dd></div>
                <div><dt>Gate</dt><dd>{nextGate(selected)}</dd></div>
                <div><dt>Rotação</dt><dd>{rotationOrder.join(" -> ")}</dd></div>
              </dl>
            </div>

            <form action={updateProductionMode} className="ops-card ops-mode-form" aria-label="Selecionar modo de producao">
              <div>
                <label htmlFor="production-mode">Modo de produção</label>
                <small>
                  {selected.production_mode_source === "manual" || selected.production_mode_locked
                    ? "Escolha manual travada para este item."
                    : selectedModeStrategy
                      ? `Padrão estratégico: ${productionModeLabel(selectedModeStrategy.mode)}. ${selectedModeStrategy.rationale}`
                      : "Sugestão padrão; altere antes de gerar o próximo pacote."}
                </small>
              </div>
              <input type="hidden" name="itemId" value={selected.id} />
              <div className="ops-mode-controls">
                <select id="production-mode" name="productionMode" defaultValue={selectedMode}>
                  {productionModeOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button className="ops-button ops-button-secondary" type="submit">Salvar modo</button>
              </div>
              <dl className="ops-mode-guidance" aria-label="Padrao por funcao editorial">
                <div><dt>ALC</dt><dd>Agnes abre atenção e ritmo.</dd></div>
                <div><dt>AUT</dt><dd>Cássia sustenta confiança.</dd></div>
                <div><dt>PRO</dt><dd>Cássia conduz CTA e lead.</dd></div>
              </dl>
            </form>

            <ContextPackCard>
              <div className="ops-section-head">
                <h2>Context Pack</h2>
                <span className="ops-stage-state">{rotuloDe(hasContextPack, !hasContextPack)}</span>
                <span>{selectedScript ? "aprovado - roteiro gerado" : hasContextPack ? "gerado" : "pré-produção"}</span>
              </div>
              {selectedScript ? (
                <div className="ops-action-bar ops-action-success">
                  <strong>Roteiro gerado e aguardando sua revisão.</strong>
                  <code>producao/roteiros/{selected.id}.json</code>
                </div>
              ) : hasContextPack ? (
                <>
                  <form action={approveAndGenerateScript} className="ops-action-bar">
                    <input type="hidden" name="itemId" value={selected.id} />
                    <button className="ops-button" type="submit">Aprovar Context Pack e gerar roteiro</button>
                    <code>producao/context-packs/{selected.id}.json</code>
                  </form>
                  <form action={generateContextPack} className="ops-action-bar ops-action-secondary">
                    <input type="hidden" name="itemId" value={selected.id} />
                    <button className="ops-button ops-button-secondary" type="submit">Regenerar Context Pack</button>
                  </form>
                </>
              ) : (
                <form action={generateContextPack} className="ops-action-bar">
                  <input type="hidden" name="itemId" value={selected.id} />
                  <button className="ops-button" type="submit">Gerar Context Pack</button>
                  <code>aguardando arquivo</code>
                </form>
              )}
              <div className="ops-context-grid">
                <section>
                  <h3>Entrada editorial</h3>
                  <dl className="ops-definition">
                    <div><dt>Target</dt><dd>{selected.target}</dd></div>
                    <div><dt>Público</dt><dd>{selected.publico}</dd></div>
                    <div><dt>Fase</dt><dd>{selected.phase}</dd></div>
                    <div><dt>Política de CTA</dt><dd>{selected.cta_policy}</dd></div>
                    <div><dt>Gatilho</dt><dd>{selectedTarget?.gatilho ?? "Não cadastrado no catálogo"}</dd></div>
                    <div><dt>Fecho</dt><dd>{selectedTarget?.fecho ?? "Não cadastrado no catálogo"}</dd></div>
                  </dl>
                </section>
                <section>
                  <h3>Limites</h3>
                  <ul className="ops-tags">
                    {selected.restricoes.map((rule) => <li key={rule}>{rule}</li>)}
                  </ul>
                </section>
              </div>
              <section className="ops-sources">
                <h3>Fontes recuperadas</h3>
                {selected.source_base_files.map((fileName) => (
                  <details key={fileName}>
                    <summary>{fileName}</summary>
                    <p>{excerptBaseFile(fileName)}</p>
                  </details>
                ))}
              </section>
            </ContextPackCard>

            {selectedScript ? (
              <ScriptReviewCard>
                <div className="ops-section-head">
                  <div>
                    <h2>Revisão do roteiro</h2>
                    <span className="ops-stage-state">{rotuloDe(etapaDoRoteiro, Boolean(selectedScript) && !etapaDoRoteiro)}</span>
                    <p className="ops-card-intro">Leia o texto completo e confira cada cena antes de liberar o HeyGen.</p>
                  </div>
                  <span>v{selectedScript.revision} - {selectedScript.status === "approved" ? "aprovado" : selectedScript.status === "changes_requested" ? "ajustes solicitados" : "aguardando revisão"}</span>
                </div>
                <div className="ops-script-fulltext">
                  <h3>Texto completo</h3>
                  <p>{selectedScript.fullText}</p>
                </div>
                {selectedScript.reviewNotes?.length ? (
                  <div className="ops-review-history">
                    <h3>Histórico de observações</h3>
                    <ul>{selectedScript.reviewNotes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}</ul>
                    {selectedScript.pendingReviewNotes?.length ? (
                      <div>
                        <strong>Observações ainda não aplicadas</strong>
                        <ul>{selectedScript.pendingReviewNotes.map((note, index) => <li key={`${note}-pending-${index}`}>{note}</li>)}</ul>
                        <p>O texto acima não foi alterado para estas observações. A aprovação e o envio ao HeyGen ficam bloqueados até resolver os pedidos pendentes.</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <div className="ops-scenes">
                  {selectedScript.scenes.map((scene) => (
                    <article key={scene.order} className="ops-scene">
                      <div className="ops-scene-index">Cena {scene.order}</div>
                      <div>
                        <strong>{scene.purpose}</strong>
                        <p>{scene.text}</p>
                        <small>{scene.direction}</small>
                      </div>
                    </article>
                  ))}
                </div>
                {selectedScript.status === "approved" ? (
                  <div className={`ops-action-bar ${formatoSemApresentador ? "" : "ops-action-success"}`}>
                    <strong>
                      {formatoSemApresentador
                        ? "Formato sem apresentadora: a peça é montada com os assets do Agnes."
                        : renderJob
                          ? `Renderizacao HeyGen: ${renderJob.status}.`
                          : renderPreflight
                            ? renderPreflight.status === "passed"
                              ? "Preflight HeyGen aprovado. Render real pausado ate novo comando."
                              : "Preflight HeyGen bloqueou o render real."
                            : "Roteiro aprovado. Execute o preflight antes de qualquer render real."}
                    </strong>
                    <code>
                      {formatoSemApresentador
                        ? `assets Agnes: ${completedAgnesAssets ? `${agnesJob?.assets.length ?? 0} gerados` : "pendentes"}`
                        : renderJob
                          ? `video_id: ${renderJob.heygenVideoId}`
                          : renderPreflight
                            ? `wallet: ${renderPreflight.walletRemainingUsd ?? "?"} USD / minimo: ${renderPreflight.minimumWalletUsd} USD`
                            : "render real pausado"}
                    </code>
                    {!formatoSemApresentador && renderPreflight?.reason ? <small>{renderPreflight.reason}</small> : null}
                    {formatoSemApresentador ? (
                      <div>
                        <p>
                          O portão de modo recusa enviar este item ao HeyGen, porque o HeyGen renderiza a
                          apresentadora falando. Alcance sai sem apresentadora: siga pela etapa Assets Agnes.
                        </p>
                        <a className="ops-next-link" href="#agnes">Ir para os assets Agnes</a>
                      </div>
                    ) : !renderJob ? (
                      renderPreflight?.status === "passed" ? (
                        <form action={submitHeyGenForScript}>
                          <input type="hidden" name="itemId" value={selected.id} />
                          <button className="ops-button" type="submit">Enviar roteiro para HeyGen</button>
                        </form>
                      ) : (
                        <form action={runHeyGenPreflight}>
                          <input type="hidden" name="itemId" value={selected.id} />
                          <button className="ops-button ops-button-secondary" type="submit">Executar preflight HeyGen</button>
                        </form>
                      )
                    ) : null}
                  </div>
                ) : (
                  <>
                    {selectedScript.pendingReviewNotes?.length ? (
                      <form action={saveManualScriptRevision} className="ops-review-form">
                        <input type="hidden" name="itemId" value={selected.id} />
                        <div>
                          <label>Editar roteiro manualmente</label>
                          <p className="ops-review-help">A aprovação está bloqueada. Ajuste as cenas abaixo; ao salvar, uma nova revisão será criada e as observações pendentes serão marcadas como resolvidas.</p>
                        </div>
                        {selectedScript.scenes.map((scene) => (
                          <fieldset key={`edit-${scene.order}`} className="ops-scene-editor">
                            <legend>Cena {scene.order} - {scene.purpose}</legend>
                            <label htmlFor={`scene-text-${scene.order}`}>Texto falado</label>
                            <textarea id={`scene-text-${scene.order}`} name={`sceneText-${scene.order}`} rows={4} defaultValue={scene.text} required />
                            <label htmlFor={`scene-direction-${scene.order}`}>Direção</label>
                            <textarea id={`scene-direction-${scene.order}`} name={`sceneDirection-${scene.order}`} rows={2} defaultValue={scene.direction} required />
                          </fieldset>
                        ))}
                        <button className="ops-button" type="submit">Salvar nova revisão e resolver pendências</button>
                      </form>
                    ) : (
                      <form action={approveScript} className="ops-action-bar">
                        <input type="hidden" name="itemId" value={selected.id} />
                        <button className="ops-button" type="submit">Aprovar roteiro{isFacelessMode(selectedMode) ? " e liberar assets Agnes" : " e executar preflight HeyGen"}</button>
                        <code>producao/roteiros/{selected.id}.json</code>
                      </form>
                    )}
                    <form action={requestChanges} className="ops-review-form">
                      <input type="hidden" name="itemId" value={selected.id} />
                      <div>
                        <label htmlFor="script-note">Solicitar ajustes</label>
                        <p className="ops-review-help">O Forja System aplica correções de acentuação e inclusão de contexto quando reconhecidas. Outras observações ficam pendentes e não alteram o roteiro automaticamente.</p>
                      </div>
                      <textarea id="script-note" name="note" rows={3} placeholder="Ex.: incluir melhor a apresentação profissional e explicar por que essa observação importa para quem chegou ao perfil." required />
                      <button className="ops-button ops-button-secondary" type="submit">Enviar ajustes para nova versão</button>
                    </form>
                  </>
                )}
            </ScriptReviewCard>
            ) : null}

            <details className="ops-card ops-config">
              <summary>Configuração do render (HeyGen e Agnes) <span className="ops-stage-state">{rotuloDe(etapaDoRender, etapaDoRoteiro && !etapaDoRender)}</span></summary>
<div className="ops-card" id="heygen">
              <div className="ops-section-head">
                <h2>{renderStageLabel(selectedMode)}</h2>
                <span>{missingHeyGen.length ? "config incompleta" : renderPreflight?.status ?? "preflight pendente"}</span>
              </div>
              <dl className="ops-definition">
                <div><dt>Avatar</dt><dd>{maskIdentifier(selectedScript?.avatarId ?? selectedContextPack?.avatarId ?? heygenConfig.avatarId)}</dd></div>
                <div><dt>Voz</dt><dd>{maskIdentifier(heygenConfig.voiceId)}</dd></div>
                <div><dt>Template</dt><dd>{maskIdentifier(heygenConfig.templateId)}</dd></div>
                <div><dt>API</dt><dd>{missingHeyGen.length ? missingHeyGen.join(", ") : "preflight sem render pago"}</dd></div>
                <div><dt>Wallet API</dt><dd>{renderPreflight ? `${renderPreflight.walletRemainingUsd ?? "?"} USD` : "não consultada"}</dd></div>
              </dl>
            </div>

            <div className="ops-card" id="agnes">
              <div className="ops-section-head">
                <h2>Agnes AI</h2>
                <span className="ops-stage-state">{rotuloDe(etapaDosAssets, etapaDoRoteiro && !etapaDosAssets)}</span>
                <span>{missingAgnes.length ? "config incompleta" : agnesJob?.status ?? "pronta"}</span>
              </div>
              <dl className="ops-definition">
                <div><dt>Modelo</dt><dd>{agnesConfig.model}</dd></div>
                <div><dt>API</dt><dd>{missingAgnes.length ? missingAgnes.join(", ") : completedAgnesAssets ? "assets já gerados" : "pronta para gerar assets"}</dd></div>
                <div><dt>Manifesto</dt><dd>{agnesJob ? `producao/assets/${selected.id}.json` : "aguardando geração"}</dd></div>
              </dl>
              {selectedScript?.status === "approved" && (selectedMode === "agnes_video" || selectedMode === "agnes_animation") ? (
                <form action={generateAgnesAssets} className="ops-action-bar">
                  <input type="hidden" name="itemId" value={selected.id} />
                  <button className="ops-button" type="submit" disabled={Boolean(missingAgnes.length) || completedAgnesAssets}>
                    {completedAgnesAssets ? "Assets Agnes gerados" : "Gerar assets Agnes"}
                  </button>
                  <code>
                    {missingAgnes.length
                      ? "configure AGNES_API_KEY"
                      : completedAgnesAssets
                        ? `concluído: ${agnesJob?.assets.length ?? 0} assets`
                        : `cenas: ${selectedScript.scenes.length}`}
                  </code>
                </form>
              ) : (
                <p>Agnes só deve ser chamada depois que o roteiro estiver aprovado.</p>
              )}
              {agnesJob?.assets.length ? (<div className="ops-asset-review">
                <strong>Revisao visual humana</strong>
                <p>Abra cada imagem, confira continuidade, ausencia de texto indevido e aderencia ao roteiro. Gerado nao significa aprovado para publicar.</p>
              </div>) : null}
              {agnesJob?.assets.length ? (
                <ul className="ops-tags">
                  {agnesJob.assets.map((asset) => (
                    <li key={asset.sceneOrder}><a href={asset.publicPath} target="_blank" rel="noreferrer">Abrir cena {asset.sceneOrder}</a><small>{asset.purpose}</small></li>
                  ))}
                </ul>
              ) : null}
            </div>
            </details>

            <AssetReviewChecklist itemId={selected.id} review={assetReview} complete={assetReviewComplete} action={saveAssetReview} regenerationAction={requestAssetRegeneration} generationAction={generateAgnesAssets} />
            <PublicationCard>
              <div className="ops-section-head">
                <h2>Enviar para Social Content AI</h2>
                <span className="ops-stage-state">{approvedPilot ? rotuloDe(etapaDaPublicacao, !etapaDaPublicacao) : completedAgnesAssets && assetReviewComplete ? "Aguardando vídeo" : "Pacote pendente"}</span>
                <span>somente após aprovação final</span>
              </div>
              {approvedPilot ? (
                <div className="ops-export">
                  <p>Pacote aprovado pronto para envio ao Social Content AI. A data vem preenchida pelo calendário editorial e pode ser alterada antes do envio.</p>
                  <code>{brand.paths.productionRoot}/aprovados/manifest.json</code>
                  <ul>
                    <li>Item: {approvedPilot.title}</li>
                    <li>Imagem: {approvedPilot.selectedImage}</li>
                    <li>Vídeo: {approvedPilot.video}</li>
                    <li>Status: {publicationReceipt ? `${publicationReceipt.status} via ${publicationReceipt.provider}` : "aguardando envio"}</li>
                  </ul>
                  {publicationReceipt ? (
                    <div className={publicationReceipt.status === "failed" ? "ops-action-bar ops-action-danger" : "ops-action-bar ops-action-success"}>
                      <strong>{publicationReceipt.status === "failed" ? "Falha no envio ao agendador." : "Envio registrado para agendamento."}</strong>
                      <code>{publicationReceipt.payloadPath}</code>
                      {publicationReceipt.failureReason ? <small>{publicationReceipt.failureReason}</small> : null}
                    </div>
                  ) : null}
                  <form action={sendToPublicationScheduler} className="ops-review-form">
                    <input type="hidden" name="itemId" value={selected.id} />
                    <div>
                      <label htmlFor="publication-scheduled-at">Data de envio</label>
                      <p className="ops-review-help">Ajuste a data se necessário; o seletor de calendário continua disponível para edição manual.</p>
                    </div>
                    <input id="publication-scheduled-at" name="scheduledAt" type="datetime-local" defaultValue={defaultPublicationScheduleLocalValue(selected)} required />
                    <label htmlFor="publication-timezone">Fuso horario</label>\n                    <input id="publication-timezone" name="timezone" defaultValue="America/Sao_Paulo" aria-describedby="publication-timezone-help" />\n                    <small id="publication-timezone-help" className="ops-review-help">Use o identificador IANA do fuso, por exemplo America/Sao_Paulo.</small>
                    <div className="ops-platforms" aria-label="Plataformas">
                      <label><input type="checkbox" name="platforms" value="instagram" defaultChecked /> Instagram</label>
                      <label><input type="checkbox" name="platforms" value="facebook" /> Facebook</label>
                      <label><input type="checkbox" name="platforms" value="youtube_shorts" /> YouTube Shorts</label>
                      <label><input type="checkbox" name="platforms" value="tiktok" /> TikTok</label>
                      <label><input type="checkbox" name="platforms" value="linkedin" /> LinkedIn</label>
                    </div>
                    <textarea name="caption" rows={4} defaultValue={publicationCaptionFor(selectedScript?.caption, approvedPilot)} placeholder="Legenda aprovada para publicação" />
                    <button className="ops-button" type="submit">Enviar para Social Content AI</button>
                  </form>
                </div>
              ) : (
                <div className="ops-action-bar ops-action-danger"><strong>{completedAgnesAssets && assetReviewComplete ? "Assets Agnes aprovados; aguardando montagem do vídeo e criação do pacote final." : assetReviewComplete ? "Checklist aprovado; aguardando a mídia final entrar no pacote de publicação." : "Aguardando aprovação dos assets antes de liberar a publicação."}</strong><small>Depois disso, o manifesto aprovado habilitará o envio ao Social Content AI.</small></div>
              )}
            </PublicationCard>

          </section>
        ) : (
          <section className="ops-card">
            <h2>Nenhum item de calendário encontrado</h2>
            <p>Confira o arquivo JSON do calendário editorial.</p>
          </section>
        )}
      </section>
    </main>
  );
}














