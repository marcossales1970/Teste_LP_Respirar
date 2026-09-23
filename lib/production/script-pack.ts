import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ContextPack } from "./context-pack";
import { getBrandCatalog, selectSceneVariant, structureKindFor, type SceneBeat, type StructureKind } from "./brand-profile";
import { recommendedProductionModeForType } from "./production-mode-strategy";
import { assertScriptQuality } from "./script-guards";

export type ScriptPack = {
  id: string;
  generatedAt: string;
  revision: number;
  sourceContextPack: string;
  status: "awaiting_human_review" | "changes_requested" | "approved";
  type: ContextPack["type"];
  target: string;
  avatarId?: string;
  durationSeconds: { min: number; max: number };
  scenes: Array<{ order: number; purpose: string; text: string; direction: string }>;
  fullText: string;
  cta: string;
  deliveryNotes: string[];
  prohibited: string[];
  nextGate: "human_script_review" | "heygen_render_preparation";
  approval?: {
    status: "approved";
    approvedAt: string;
    approvedBy: "human";
  };
  reviewNotes?: string[];
  pendingReviewNotes?: string[];
  productionMode?: string;
  structureKind?: StructureKind;
  structureVariant?: string;
  ctaCurto?: string;
  caption?: string;
  warnings?: string[];
};

/** Copy autoral por item: substitui os padroes da marca naquilo que o operador escrever. */
export type ScriptCopyPack = {
  pergunta?: string;
  legenda?: string;
  cenas?: Record<string, string>;
};

export type ScriptSceneEdit = Pick<ScriptPack["scenes"][number], "order" | "text" | "direction">;

const outputRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao", "roteiros");

const portugueseCorrections: Array<[RegExp, string]> = [
  [/\bCassia\b/g, "Cássia"],
  [/\bsaude\b/g, "saúde"],
  [/\bMetodo\b/g, "Método"],
  [/\bcomeco\b/g, "começo"],
  [/\bobservacao\b/g, "observação"],
  [/\bVoce\b/g, "Você"],
  [/\bvoce\b/g, "você"],
  [/\bja\b/g, "já"],
  [/\brespiracao\b/g, "respiração"],
  [/\bmuda-la\b/g, "mudá-la"],
  [/\besta\b/g, "está"],
  [/\bmodifica-la\b/g, "modificá-la"],
  [/\bnao\b/g, "não"],
  [/\btambem\b/g, "também"],
  [/\bhistoria\b/g, "história"],
  [/\bpresenca\b/g, "presença"],
  [/\burgencia\b/g, "urgência"],
  [/\bdiagnostico\b/g, "diagnóstico"],
  [/\bprescricao\b/g, "prescrição"],
  [/\bvarias\b/g, "várias"],
  [/\bmedio\b/g, "médio"],
  [/\bproximo\b/g, "próximo"],
  [/\btecnica\b/g, "técnica"],
  [/\bexplicacao\b/g, "explicação"],
];

export function restorePortugueseAccents(text: string): string {
  return portugueseCorrections.reduce((corrected, [pattern, replacement]) => corrected.replace(pattern, replacement), text);
}

/** Fecha a frase quando falta pontuacao terminal, evitando emendar cenas no texto falado. */
export function ensureSentenceEnd(text: string): string {
  return /[.!?]\s*$/.test(text) ? text : `${text}.`;
}

const copyRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao", "copias");

/** Le a copy autoral do item, quando existir. Ausencia nao e erro: cai nos padroes da marca. */
export function readCopyPack(id: string): ScriptCopyPack | null {
  const file = path.join(copyRoot, `${id}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as ScriptCopyPack;
}

function resolveBeatText(pack: ContextPack, beat: SceneBeat, copy: ScriptCopyPack | null): string {
  const { profile } = getBrandCatalog();
  if (beat.source === "intro") return profile.presenter.introduction;
  if (beat.source === "pauta") return ensureSentenceEnd(restorePortugueseAccents(pack.pauta));
  const autoral = copy?.cenas?.[beat.purpose];
  if (autoral) return ensureSentenceEnd(restorePortugueseAccents(autoral));
  if (beat.purpose === "fechamento") return profile.closings[pack.type].text;
  const padrao = profile.beatDefaults[beat.purpose];
  if (!padrao) throw new Error(`Cena ${beat.purpose} sem fala autoral e sem padrao definido em brands/${profile.id}/profile.json.`);
  return ensureSentenceEnd(restorePortugueseAccents(padrao));
}

function resolveDirection(beat: SceneBeat, kind: StructureKind): string {
  const { visual } = getBrandCatalog().profile;
  if (kind === "presenter") return visual.presenterDirections[beat.purpose] ?? visual.sceneBriefs[beat.purpose] ?? "";
  return `Visual Agnes: ${visual.sceneBriefs[beat.purpose]}. Nenhuma pessoa fala para a camera.`;
}

/** Monta a legenda do post a partir do texto falado e da politica de CTA da marca. */
export function buildCaption(pack: ContextPack, fullText: string, copy: ScriptCopyPack | null): string {
  const { profile } = getBrandCatalog();
  const pauta = pack.pauta.trim();
  const pautaJaNoCorpo = fullText.includes(pauta);
  const pergunta = copy?.pergunta?.trim()
    || profile.captionQuestions[pack.type]
    || (pauta.endsWith("?") && !pautaJaNoCorpo ? pauta : "");
  return profile.captions[pack.type].template
    .replace("{corpo}", copy?.legenda?.trim() || fullText)
    .replace("{pergunta}", pergunta)
    .replace("{cta}", profile.closings[pack.type].cta)
    .trim();
}

export function buildScriptPack(pack: ContextPack): ScriptPack {
  const { profile } = getBrandCatalog();
  const productionMode = pack.production_mode ?? recommendedProductionModeForType(pack.type).mode;
  const kind = structureKindFor(productionMode);
  const variant = selectSceneVariant(pack.type, kind, pack);
  const beats = variant.beats;

  const copy = readCopyPack(pack.id);
  const scenes = beats.map((beat, index) => ({
    order: index + 1,
    purpose: beat.purpose,
    text: resolveBeatText(pack, beat, copy),
    direction: resolveDirection(beat, kind),
  }));

  const warnings = assertScriptQuality({
    profile,
    type: pack.type,
    kind,
    productionMode,
    pauta: pack.pauta,
    scenes,
  }).map((issue) => issue.message);

  const fullText = scenes.map((scene) => ensureSentenceEnd(scene.text)).join(" ");

  return {
    id: pack.id,
    generatedAt: new Date().toISOString(),
    revision: 1,
    sourceContextPack: `producao/context-packs/${pack.id}.json`,
    status: "awaiting_human_review",
    type: pack.type,
    target: pack.target,
    avatarId: pack.avatarId,
    productionMode,
    structureKind: kind,
    structureVariant: variant.id,
    durationSeconds: { min: 25, max: 40 },
    scenes,
    fullText,
    caption: buildCaption(pack, fullText, copy),
    cta: pack.cta,
    ctaCurto: pack.ctaCurto,
    deliveryNotes: profile.tone.deliveryNotes,
    prohibited: pack.proibido,
    nextGate: "human_script_review",
    warnings,
  };
}

export async function writeScriptPack(pack: ContextPack): Promise<string> {
  const script = buildScriptPack(pack);
  await mkdir(outputRoot, { recursive: true });

  const destination = path.join(outputRoot, `${pack.id}.json`);
  await writeFile(destination, JSON.stringify(script, null, 2) + "\n", "utf8");
  return destination;
}

export async function approveScriptPack(filePath: string): Promise<ScriptPack> {
  const script = JSON.parse(await readFile(filePath, "utf8")) as ScriptPack;
  if (script.pendingReviewNotes?.length) throw new Error("Existem observacoes editoriais pendentes; resolva-as antes de aprovar o roteiro.");
  const approvedScript: ScriptPack = {
    ...script,
    status: "approved",
    nextGate: "heygen_render_preparation",
    approval: {
      status: "approved",
      approvedAt: new Date().toISOString(),
      approvedBy: "human",
    },
  };

  await writeFile(filePath, JSON.stringify(approvedScript, null, 2) + "\n", "utf8");
  return approvedScript;
}

export async function requestScriptChanges(filePath: string, note: string): Promise<ScriptPack> {
  const script = JSON.parse(await readFile(filePath, "utf8")) as ScriptPack;
  const revisedScript = buildRevisedScript(script, note);

  await writeFile(filePath, JSON.stringify(revisedScript, null, 2) + "\n", "utf8");
  return revisedScript;
}

export async function applyManualScriptChanges(filePath: string, edits: ScriptSceneEdit[]): Promise<ScriptPack> {
  const script = JSON.parse(await readFile(filePath, "utf8")) as ScriptPack;
  const revisedScript = buildManualScriptRevision(script, edits);

  await writeFile(filePath, JSON.stringify(revisedScript, null, 2) + "\n", "utf8");
  return revisedScript;
}

export function buildManualScriptRevision(script: ScriptPack, edits: ScriptSceneEdit[]): ScriptPack {
  if (script.status === "approved") throw new Error("Um roteiro aprovado nao pode ser editado sem reabrir a revisao.");
  if (edits.length !== script.scenes.length) throw new Error("Todas as cenas do roteiro devem ser enviadas para revisao.");

  const scenes = script.scenes.map((scene) => {
    const edit = edits.find((candidate) => candidate.order === scene.order);
    if (!edit) throw new Error(`Cena ${scene.order} nao encontrada na revisao manual.`);
    const text = edit.text.trim();
    const direction = edit.direction.trim();
    if (!text || !direction) throw new Error(`Cena ${scene.order} precisa de texto e direcao.`);
    return { ...scene, text, direction };
  });
  const fullText = scenes.map((scene) => ensureSentenceEnd(scene.text)).join(" ");
  const changed = scenes.some((scene, index) => (
    scene.text !== script.scenes[index]?.text || scene.direction !== script.scenes[index]?.direction
  ));
  if (!changed) throw new Error("Edite ao menos uma cena antes de salvar uma nova revisao.");

  return {
    ...script,
    generatedAt: new Date().toISOString(),
    revision: (script.revision ?? 1) + 1,
    status: "awaiting_human_review",
    scenes,
    fullText,
    nextGate: "human_script_review",
    pendingReviewNotes: [],
    approval: undefined,
  };
}

export function buildRevisedScript(script: ScriptPack, note: string): ScriptPack {
  const normalizedNote = note.toLocaleLowerCase();
  const requestsAccentCorrection = normalizedNote.includes("acent") || normalizedNote.includes("ortograf");
  const requestsProfileContext = normalizedNote.includes("chegou ao perfil")
    || normalizedNote.includes("explicacao mais clara")
    || normalizedNote.includes("explicação mais clara");
  const contextScene = {
    order: 0,
    purpose: "contexto",
    text: "Se você está chegando agora ao perfil, aqui a proposta é observar a respiração com mais clareza antes de tentar modificá-la.",
    direction: "Falar diretamente com quem acabou de conhecer o perfil, mantendo acolhimento e objetividade.",
  };
  let scenes = requestsProfileContext && !script.scenes.some((scene) => scene.purpose === "contexto")
    ? [...script.scenes.slice(0, 2), contextScene, ...script.scenes.slice(2)]
    : script.scenes;
  if (requestsAccentCorrection) {
    scenes = scenes.map((scene) => ({
      ...scene,
      text: restorePortugueseAccents(scene.text),
      direction: restorePortugueseAccents(scene.direction),
    }));
  }
  const orderedScenes = scenes.map((scene, index) => ({ ...scene, order: index + 1 }));
  const fullText = orderedScenes.map((scene) => ensureSentenceEnd(scene.text)).join(" ");
  const textChanged = fullText !== script.fullText
    || orderedScenes.some((scene, index) => scene.direction !== script.scenes[index]?.direction);

  if (!textChanged) {
    return {
      ...script,
      status: "changes_requested",
      reviewNotes: [...(script.reviewNotes ?? []), note],
      pendingReviewNotes: [...(script.pendingReviewNotes ?? []), note],
      approval: undefined,
    };
  }

  return {
    ...script,
    generatedAt: new Date().toISOString(),
    revision: (script.revision ?? 1) + 1,
    status: "awaiting_human_review",
    scenes: orderedScenes,
    fullText,
    nextGate: "human_script_review",
    reviewNotes: [...(script.reviewNotes ?? []), note],
    pendingReviewNotes: (script.pendingReviewNotes ?? []).filter((pendingNote) => pendingNote !== note),
    approval: undefined,
  };
}
