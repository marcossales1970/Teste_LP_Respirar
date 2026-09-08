import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ContextPack } from "./context-pack";

export type ScriptPack = {
  id: string;
  generatedAt: string;
  revision: number;
  sourceContextPack: string;
  status: "awaiting_human_review" | "changes_requested" | "approved";
  type: ContextPack["type"];
  target: string;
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
};

const outputRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao", "roteiros");

export function buildScriptPack(pack: ContextPack): ScriptPack {
  const scenes = [
    {
      order: 1,
      purpose: "apresentacao",
      text: "Eu sou Cassia Saito, profissional da saude e do movimento, especialista em Yoga e Breathwork. No Metodo 3R, eu comeco pela observacao.",
      direction: "Cassia em plano medio, olhar para a camera, apresentacao natural e segura, sem tom de anuncio.",
    },
    {
      order: 2,
      purpose: "identificacao",
      text: `${pack.pauta}`,
      direction: "Cassia em plano medio, olhar para a camera, tom calmo e curioso.",
    },
    {
      order: 3,
      purpose: "observacao",
      text: "Antes de tentar corrigir, experimente apenas perceber como ela esta agora.",
      direction: "Pausa breve entre as frases; gesto discreto indicando observacao, sem demonstrar tecnica.",
    },
    {
      order: 4,
      purpose: "fechamento",
      text: "Um sinal isolado nao conta a historia inteira. O contexto tambem importa.",
      direction: "Encerrar com presenca e naturalidade, sem promessa ou urgencia.",
    },
  ];

  return {
    id: pack.id,
    generatedAt: new Date().toISOString(),
    revision: 1,
    sourceContextPack: `producao/context-packs/${pack.id}.json`,
    status: "awaiting_human_review",
    type: pack.type,
    target: pack.target,
    durationSeconds: { min: 25, max: 40 },
    scenes,
    fullText: scenes.map((scene) => scene.text).join(" "),
    cta: pack.cta,
    deliveryNotes: [
      "Falar em primeira pessoa quando fizer sentido.",
      "Manter ritmo sereno, proximo, profissional e educativo.",
      "Nao transformar a observacao em diagnostico ou prescricao.",
    ],
    prohibited: pack.proibido,
    nextGate: "human_script_review",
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

export function buildRevisedScript(script: ScriptPack, note: string): ScriptPack {
  const normalizedNote = note.toLocaleLowerCase();
  const requestsProfileContext = normalizedNote.includes("chegou ao perfil")
    || normalizedNote.includes("explicacao mais clara")
    || normalizedNote.includes("explicação mais clara");
  const contextScene = {
    order: 0,
    purpose: "contexto",
    text: "Se voce esta chegando agora ao perfil, aqui a proposta e observar a respiracao com mais clareza antes de tentar modifica-la.",
    direction: "Falar diretamente com quem acabou de conhecer o perfil, mantendo acolhimento e objetividade.",
  };
  const scenes = requestsProfileContext && !script.scenes.some((scene) => scene.purpose === "contexto")
    ? [...script.scenes.slice(0, 2), contextScene, ...script.scenes.slice(2)]
    : script.scenes;
  const orderedScenes = scenes.map((scene, index) => ({ ...scene, order: index + 1 }));

  return {
    ...script,
    generatedAt: new Date().toISOString(),
    revision: (script.revision ?? 1) + 1,
    status: "awaiting_human_review",
    scenes: orderedScenes,
    fullText: orderedScenes.map((scene) => scene.text).join(" "),
    nextGate: "human_script_review",
    reviewNotes: [...(script.reviewNotes ?? []), note],
    approval: undefined,
  };
}
