import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createHeyGenVideo, getHeyGenConfig, maskIdentifier, missingHeyGenConfig, runHeyGenRenderPreflight } from "../../lib/heygen";
import { approveContextPack, type CalendarItem, type ContextPack, type ProductionMode, writeContextPack } from "../../lib/production/context-pack";
import { lintScriptHealth } from "../../lib/production/health-lint";
import { updateEditorialProductionMode, updateEditorialStatus } from "../../lib/production/editorial-queue";
import { effectiveProductionMode, productionModeSourceText, recommendedProductionModeForType } from "../../lib/production/production-mode-strategy";
import { applyManualScriptChanges, approveScriptPack, requestScriptChanges, type ScriptPack, writeScriptPack } from "../../lib/production/script-pack";
import { readRenderJob, readRenderPreflight, renderIdempotencyKey, writeRenderJob, writeRenderPreflight } from "../../lib/production/render-job";
import { assertActiveAvatarId, getProductionTarget, productionTargets, rotationOrder } from "../../lib/production/target-catalog";
import { generateAgnesAssetsForScript, getAgnesConfig, missingAgnesConfig, readAgnesAssetJob } from "../../lib/production/agnes-assets";
import { defaultPublicationCaption, defaultPublicationScheduleLocalValue, dispatchApprovedPublication, readPublicationReceipt, type PublicationPlatform } from "../../lib/production/publication-dispatch";
import { activeBrandId, brandPaths, getBrandCatalog, listBrandProjects, setActiveBrand } from "../../lib/production/brand-profile";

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
  { value: "avatar", label: "Avatar Cassia", help: "HeyGen com apresentadora" },
  { value: "agnes_video", label: "Video Agnes", help: "Cena gerada por Agnes" },
  { value: "agnes_animation", label: "Animacao Agnes", help: "Movimento conceitual" },
  { value: "static_carousel", label: "Carrossel estatico", help: "Imagens e legenda" },
];

function productionModeLabel(mode: ProductionMode | undefined) {
  return productionModeOptions.find((option) => option.value === (mode ?? "avatar"))?.label ?? "Avatar Cassia";
}
function statusLabel(item: CalendarItem) {
  return item.status;
}

function typeName(type: CalendarItem["type"]) {
  const names = { alc: "Alcance", aut: "Autoridade", pro: "Promocional" };
  return names[type];
}

function nextGate(item: CalendarItem) {
  const script = item ? readScriptStatus(item.id) : null;
  if (script?.status === "approved") return "Preparar renderizacao HeyGen";
  if (script) return "Revisao humana do roteiro";
  if (existsSync(path.join(contextPackRoot(), `${item.id}.json`))) return "Aprovar Context Pack e gerar roteiro";
  if (item.status === "planned") return "Gerar Context Pack";
  if (item.status === "context_ready") return "Gerar roteiro no dashboard";
  if (item.status === "script_ready") return "Revisao humana";
  if (item.status === "approved") return "HeyGen + Agnes";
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
  if (!productionModeOptions.some((option) => option.value === mode)) throw new Error(`Modo de producao invalido: ${mode}`);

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
  const preflight = await runRenderPreflightForScript(approvedScript);
  if (preflight.ok) await updateEditorialStatus(itemId, "render_preflight_passed");
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&render=${preflight.ok ? "preflight-passed" : "preflight-blocked"}`);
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
  redirect(`/producao?item=${itemId}&render=${preflight.ok ? "preflight-passed" : "preflight-blocked"}`);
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
  const scriptPath = path.join(scriptRoot(), `${itemId}.json`);
  if (!existsSync(scriptPath)) throw new Error(`Roteiro nao encontrado: ${itemId}`);

  const script = readJson<ScriptPack>(scriptPath, {} as ScriptPack);
  const existingJob = await readAgnesAssetJob(itemId);
  if (hasCompletedAgnesAssets(script, existingJob)) {
    revalidatePath("/producao");
    redirect(`/producao?item=${itemId}&agnes=already-generated`);
  }

  await generateAgnesAssetsForScript(scriptPath);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&agnes=generated`);
}

async function sendToPublicationScheduler(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const scheduledAt = String(formData.get("scheduledAt") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "America/Sao_Paulo").trim() || "America/Sao_Paulo";
  const caption = String(formData.get("caption") ?? "").trim();
  const platforms = formData.getAll("platforms").map((platform) => String(platform)).filter(Boolean) as PublicationPlatform[];

  const receipt = await dispatchApprovedPublication({ itemId, scheduledAt, timezone, caption, platforms });
  if (receipt.status !== "failed") await updateEditorialStatus(itemId, "scheduled");

  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&publication=${receipt.status}`);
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

export const metadata = { title: "Forja - Central de Produção" };

export default async function ProductionDashboard({
  searchParams,
}: {
  searchParams?: Promise<{ item?: string }>;
}) {
  const params = await searchParams;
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
  const selected = calendar.items.find((item) => item.id === params?.item) ?? calendar.items[0];
  const firstBatch = calendar.items.slice(0, calendar.batch_size);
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
  const completedAgnesAssets = hasCompletedAgnesAssets(selectedScript, agnesJob);
  const selectedTarget = selected ? getProductionTarget(selected.target) : null;
  const selectedMode = selected ? effectiveProductionMode(selected) : "avatar";
  const selectedModeStrategy = selected ? recommendedProductionModeForType(selected.type) : null;
  const currentStage = workflowStage(selected, hasContextPack, selectedScript);
  const workflowStages = [
    { label: "Pauta", anchor: "fila" },
    { label: "Context Pack", anchor: "context-pack" },
    { label: "Roteiro", anchor: "roteiro" },
    { label: "HeyGen", anchor: "heygen" },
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
          <a className="is-current" href="#fila"><span aria-hidden="true">01</span>Producao</a>
          <a href="#context-pack"><span aria-hidden="true">02</span>Context Pack</a>
          <a href="#roteiro"><span aria-hidden="true">03</span>Roteiro</a>
          <a href="#publicacao"><span aria-hidden="true">04</span>Publicacao</a>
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
        <div className="ops-status-panel" aria-label="Resumo do fluxo">
          <div><small>Calendario</small><span>{calendar.items.length}<b> itens</b></span></div>
          <div><small>Primeiro lote</small><span>{calendar.batch_size}<b> pautas</b></span></div>
          <div><small>Catalogo</small><span>{productionTargets.length}<b> alvos</b></span></div>
        </div>
      </section>

      <section className="ops-grid" id="fila">
        <aside className="ops-queue" aria-label="Fila editorial">
          <div className="ops-section-head">
            <div><h2>Fila editorial</h2><p>Primeiro lote</p></div>
            <span>{firstBatch.length}</span>
          </div>
          <div className="ops-list">
            {firstBatch.map((item) => {
              const modeStrategy = recommendedProductionModeForType(item.type);
              const mode = effectiveProductionMode(item);
              return (
                <Link
                  key={item.id}
                  href={`/producao?item=${item.id}`}
                  className={`ops-row${selected?.id === item.id ? " is-active" : ""}`}
                >
                  <span className="ops-row-index">D{String(item.day).padStart(2, "0")} · V{item.slot}</span>
                  <strong>{item.pauta}</strong>
                  <small><b>{typeName(item.type)}</b>{statusLabel(item)}</small>
                  <em className="ops-production-hint">
                    {productionModeLabel(mode)} - {modeStrategy.queueHint}
                  </em>
                </Link>
              );
            })}
          </div>
        </aside>

        {selected ? (
          <section className="ops-workspace">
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
                <div><dt>Rotacao</dt><dd>{rotationOrder.join(" -> ")}</dd></div>
              </dl>
            </div>

            <form action={updateProductionMode} className="ops-card ops-mode-form" aria-label="Selecionar modo de producao">
              <div>
                <label htmlFor="production-mode">Modo de producao</label>
                <small>
                  {selected.production_mode_source === "manual" || selected.production_mode_locked
                    ? "Escolha manual travada para este item."
                    : selectedModeStrategy
                      ? `Padrao estrategico: ${productionModeLabel(selectedModeStrategy.mode)}. ${selectedModeStrategy.rationale}`
                      : "Sugestao padrao; altere antes de gerar o proximo pacote."}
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
                <div><dt>ALC</dt><dd>Agnes abre atencao e ritmo.</dd></div>
                <div><dt>AUT</dt><dd>Cassia sustenta confianca.</dd></div>
                <div><dt>PRO</dt><dd>Cassia conduz CTA e lead.</dd></div>
              </dl>
            </form>

            <div className="ops-card" id="context-pack">
              <div className="ops-section-head">
                <h2>Context Pack</h2>
                <span>{selectedScript ? "aprovado - roteiro gerado" : hasContextPack ? "gerado" : "pre-producao"}</span>
              </div>
              {selectedScript ? (
                <div className="ops-action-bar ops-action-success">
                  <strong>Roteiro gerado e aguardando sua revisao.</strong>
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
                    <div><dt>Publico</dt><dd>{selected.publico}</dd></div>
                    <div><dt>Fase</dt><dd>{selected.phase}</dd></div>
                    <div><dt>Politica de CTA</dt><dd>{selected.cta_policy}</dd></div>
                    <div><dt>Gatilho</dt><dd>{selectedTarget?.gatilho ?? "Nao cadastrado no catalogo"}</dd></div>
                    <div><dt>Fecho</dt><dd>{selectedTarget?.fecho ?? "Nao cadastrado no catalogo"}</dd></div>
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
            </div>

            {selectedScript ? (
              <div className="ops-card" id="roteiro">
                <div className="ops-section-head">
                  <div>
                    <h2>Revisao do roteiro</h2>
                    <p className="ops-card-intro">Leia o texto completo e confira cada cena antes de liberar o HeyGen.</p>
                  </div>
                  <span>v{selectedScript.revision} - {selectedScript.status === "approved" ? "aprovado" : selectedScript.status === "changes_requested" ? "ajustes solicitados" : "aguardando revisao"}</span>
                </div>
                <div className="ops-script-fulltext">
                  <h3>Texto completo</h3>
                  <p>{selectedScript.fullText}</p>
                </div>
                {selectedScript.reviewNotes?.length ? (
                  <div className="ops-review-history">
                    <h3>Historico de observacoes</h3>
                    <ul>{selectedScript.reviewNotes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}</ul>
                    {selectedScript.pendingReviewNotes?.length ? (
                      <div>
                        <strong>Observacoes ainda nao aplicadas</strong>
                        <ul>{selectedScript.pendingReviewNotes.map((note, index) => <li key={`${note}-pending-${index}`}>{note}</li>)}</ul>
                        <p>O texto acima nao foi alterado para estas observacoes. A aprovacao e o envio ao HeyGen ficam bloqueados ate resolver os pedidos pendentes.</p>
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
                  <div className="ops-action-bar ops-action-success">
                    <strong>
                      {renderJob
                        ? `Renderizacao HeyGen: ${renderJob.status}.`
                        : renderPreflight
                          ? renderPreflight.status === "passed"
                            ? "Preflight HeyGen aprovado. Render real pausado ate novo comando."
                            : "Preflight HeyGen bloqueou o render real."
                          : "Roteiro aprovado. Execute o preflight antes de qualquer render real."}
                    </strong>
                    <code>
                      {renderJob
                        ? `video_id: ${renderJob.heygenVideoId}`
                        : renderPreflight
                          ? `wallet: ${renderPreflight.walletRemainingUsd ?? "?"} USD / minimo: ${renderPreflight.minimumWalletUsd} USD`
                          : "render real pausado"}
                    </code>
                    {renderPreflight?.reason ? <small>{renderPreflight.reason}</small> : null}
                    {!renderJob ? (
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
                          <p className="ops-review-help">A aprovacao esta bloqueada. Ajuste as cenas abaixo; ao salvar, uma nova revisao sera criada e as observacoes pendentes serao marcadas como resolvidas.</p>
                        </div>
                        {selectedScript.scenes.map((scene) => (
                          <fieldset key={`edit-${scene.order}`} className="ops-scene-editor">
                            <legend>Cena {scene.order} - {scene.purpose}</legend>
                            <label htmlFor={`scene-text-${scene.order}`}>Texto falado</label>
                            <textarea id={`scene-text-${scene.order}`} name={`sceneText-${scene.order}`} rows={4} defaultValue={scene.text} required />
                            <label htmlFor={`scene-direction-${scene.order}`}>Direcao</label>
                            <textarea id={`scene-direction-${scene.order}`} name={`sceneDirection-${scene.order}`} rows={2} defaultValue={scene.direction} required />
                          </fieldset>
                        ))}
                        <button className="ops-button" type="submit">Salvar nova revisao e resolver pendencias</button>
                      </form>
                    ) : (
                      <form action={approveScript} className="ops-action-bar">
                        <input type="hidden" name="itemId" value={selected.id} />
                        <button className="ops-button" type="submit">Aprovar roteiro e executar preflight HeyGen</button>
                        <code>producao/roteiros/{selected.id}.json</code>
                      </form>
                    )}
                    <form action={requestChanges} className="ops-review-form">
                      <input type="hidden" name="itemId" value={selected.id} />
                      <div>
                        <label htmlFor="script-note">Solicitar ajustes</label>
                        <p className="ops-review-help">O Metodo3R aplica correcoes de acentuacao e inclusao de contexto quando reconhecidas. Outras observacoes ficam pendentes e nao alteram o roteiro automaticamente.</p>
                      </div>
                      <textarea id="script-note" name="note" rows={3} placeholder="Ex.: incluir melhor a apresentacao profissional e explicar por que essa observacao importa para quem chegou ao perfil." required />
                      <button className="ops-button ops-button-secondary" type="submit">Enviar ajustes para nova versao</button>
                    </form>
                  </>
                )}
              </div>
            ) : null}

            <div className="ops-card" id="heygen">
              <div className="ops-section-head">
                <h2>HeyGen</h2>
                <span>{missingHeyGen.length ? "config incompleta" : renderPreflight?.status ?? "preflight pendente"}</span>
              </div>
              <dl className="ops-definition">
                <div><dt>Avatar</dt><dd>{maskIdentifier(selectedScript?.avatarId ?? selectedContextPack?.avatarId ?? heygenConfig.avatarId)}</dd></div>
                <div><dt>Voz</dt><dd>{maskIdentifier(heygenConfig.voiceId)}</dd></div>
                <div><dt>Template</dt><dd>{maskIdentifier(heygenConfig.templateId)}</dd></div>
                <div><dt>API</dt><dd>{missingHeyGen.length ? missingHeyGen.join(", ") : "preflight sem render pago"}</dd></div>
                <div><dt>Wallet API</dt><dd>{renderPreflight ? `${renderPreflight.walletRemainingUsd ?? "?"} USD` : "nao consultada"}</dd></div>
              </dl>
            </div>

            <div className="ops-card" id="agnes">
              <div className="ops-section-head">
                <h2>Agnes AI</h2>
                <span>{missingAgnes.length ? "config incompleta" : agnesJob?.status ?? "pronta"}</span>
              </div>
              <dl className="ops-definition">
                <div><dt>Modelo</dt><dd>{agnesConfig.model}</dd></div>
                <div><dt>API</dt><dd>{missingAgnes.length ? missingAgnes.join(", ") : completedAgnesAssets ? "assets ja gerados" : "pronta para gerar assets"}</dd></div>
                <div><dt>Manifesto</dt><dd>{agnesJob ? `producao/assets/${selected.id}.json` : "aguardando geracao"}</dd></div>
              </dl>
              {selectedScript?.status === "approved" ? (
                <form action={generateAgnesAssets} className="ops-action-bar">
                  <input type="hidden" name="itemId" value={selected.id} />
                  <button className="ops-button" type="submit" disabled={Boolean(missingAgnes.length) || completedAgnesAssets}>
                    {completedAgnesAssets ? "Assets Agnes gerados" : "Gerar assets Agnes"}
                  </button>
                  <code>
                    {missingAgnes.length
                      ? "configure AGNES_API_KEY"
                      : completedAgnesAssets
                        ? `concluido: ${agnesJob?.assets.length ?? 0} assets`
                        : `cenas: ${selectedScript.scenes.length}`}
                  </code>
                </form>
              ) : (
                <p>Agnes so deve ser chamada depois que o roteiro estiver aprovado.</p>
              )}
              {agnesJob?.assets.length ? (
                <ul className="ops-tags">
                  {agnesJob.assets.map((asset) => (
                    <li key={asset.sceneOrder}>Cena {asset.sceneOrder}: {asset.imagePath}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="ops-card" id="publicacao">
              <div className="ops-section-head">
                <h2>Enviar para Social Content AI</h2>
                <span>somente apos aprovacao final</span>
              </div>
              {approvedPilot ? (
                <div className="ops-export">
                  <p>Pacote aprovado pronto para envio ao Social Content AI. A data vem preenchida pelo calendario editorial e pode ser alterada antes do envio.</p>
                  <code>Avatar_videos/piloto-metodo3r/producao/aprovados/manifest.json</code>
                  <ul>
                    <li>Item: {approvedPilot.title}</li>
                    <li>Imagem: {approvedPilot.selectedImage}</li>
                    <li>Video: {approvedPilot.video}</li>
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
                      <p className="ops-review-help">Ajuste a data se necessario; o seletor de calendario continua disponivel para edicao manual.</p>
                    </div>
                    <input id="publication-scheduled-at" name="scheduledAt" type="datetime-local" defaultValue={defaultPublicationScheduleLocalValue(selected)} required />
                    <input name="timezone" defaultValue="America/Sao_Paulo" aria-label="Timezone" />
                    <div className="ops-platforms" aria-label="Plataformas">
                      <label><input type="checkbox" name="platforms" value="instagram" defaultChecked /> Instagram</label>
                      <label><input type="checkbox" name="platforms" value="facebook" /> Facebook</label>
                      <label><input type="checkbox" name="platforms" value="youtube_shorts" /> YouTube Shorts</label>
                      <label><input type="checkbox" name="platforms" value="tiktok" /> TikTok</label>
                      <label><input type="checkbox" name="platforms" value="linkedin" /> LinkedIn</label>
                    </div>
                    <textarea name="caption" rows={4} defaultValue={defaultPublicationCaption(approvedPilot)} placeholder="Legenda aprovada para publicacao" />
                    <button className="ops-button" type="submit">Enviar para Social Content AI</button>
                  </form>
                </div>
              ) : (
                <p>Nenhum pacote aprovado encontrado para exportacao.</p>
              )}
            </div>

          </section>
        ) : (
          <section className="ops-card">
            <h2>Nenhum item de calendario encontrado</h2>
            <p>Confira o arquivo JSON do calendario editorial.</p>
          </section>
        )}
      </section>
    </main>
  );
}
