import { lintHealthText } from "./health-lint";
import type { BrandProfile, StructureKind } from "./brand-profile";
import type { EditorialFunction } from "./target-catalog";

export type ScriptQualityIssue = {
  code:
    | "presenter_intro_in_faceless"
    | "closing_repeats_pauta"
    | "repeated_scene_content"
    | "scene_opens_with_reference"
    | "orphan_pronoun"
    | "missing_visual_brief"
    | "faceless_carrying_conversion"
    | "claim_review";
  severity: "blocker" | "warning";
  message: string;
};

export type ScriptQualityInput = {
  profile: BrandProfile;
  type: EditorialFunction;
  kind: StructureKind;
  productionMode: string;
  pauta: string;
  scenes: Array<{ order: number; purpose: string; text: string }>;
};

const PRONOMES = /\b(ela|ele|elas|eles)\b/i;

/** Abertura de cena que aponta para algo sem nomear: o defeito que a guarda de pronome nao pegava. */
const ABERTURA_REFERENCIAL = /^\s*(esse|essa|este|esta|isso|isto|ele|ela|eles|elas|aquele|aquela)\b/i;
const ANTECEDENTES = /\b(respiração|padrão|sinal|suspiro|voz|postura|técnica|avaliação|contexto|corpo|movimento|pausa|ar|rotina)\b/i;

/** Palavras de conteudo, para comparar repeticao sem depender de palavras vazias. */
function conteudo(texto: string): string[] {
  return (texto.toLowerCase().match(/[a-zà-ÿ]{4,}/g) ?? []);
}

/**
 * Verifica a qualidade editorial de um roteiro contra as regras da marca.
 * Devolve todos os achados; so os blockers impedem a gravacao.
 * @param input roteiro em formacao, com marca, funcao, formato e cenas
 * @returns lista de achados, cada um com code, severity e message
 */
export function checkScriptQuality(input: ScriptQualityInput): ScriptQualityIssue[] {
  const { profile, type, kind, productionMode, pauta, scenes } = input;
  const issues: ScriptQualityIssue[] = [];
  const texto = scenes.map((scene) => scene.text).join(" ");
  const faceless = profile.guards.facelessKinds.includes(productionMode);

  if (faceless && kind === "faceless") {
    const apresentacao = profile.presenter.introduction;
    const assinatura = apresentacao.split(".")[0];
    if (texto.includes(profile.presenter.name) || texto.includes(assinatura)) {
      issues.push({
        code: "presenter_intro_in_faceless",
        severity: "blocker",
        message: `Formato ${productionMode} nao pode se apresentar como ${profile.presenter.name}.`,
      });
    }
  }

  const fecho = scenes[scenes.length - 1];
  if (fecho) {
    const palavrasPauta = new Set(conteudo(pauta));
    const comuns = conteudo(fecho.text).filter((palavra) => palavrasPauta.has(palavra));
    if (new Set(comuns).size >= 3) {
      issues.push({
        code: "closing_repeats_pauta",
        severity: "blocker",
        message: `O fechamento repete a pauta (${[...new Set(comuns)].join(", ")}).`,
      });
    }
  }

  scenes.forEach((primeira, i) => {
    scenes.slice(i + 1).forEach((segunda) => {
      const palavras = new Set(conteudo(primeira.text));
      const comuns = [...new Set(conteudo(segunda.text).filter((palavra) => palavras.has(palavra)))];
      if (comuns.length >= 3) {
        issues.push({
          code: "repeated_scene_content",
          severity: "blocker",
          message: `Cenas ${primeira.order} e ${segunda.order} repetem conteudo (${comuns.join(", ")}).`,
        });
      }
    });
  });

  scenes.forEach((scene) => {
    if (!ABERTURA_REFERENCIAL.test(scene.text)) return;
    issues.push({
      code: "scene_opens_with_reference",
      severity: "blocker",
      message: `Cena ${scene.order} abre com referencia em vez de nomear o sujeito ("${scene.text.split(/\s+/)[0]}"). Diga de que se trata.`,
    });
  });

  scenes.forEach((scene, index) => {
    if (!PRONOMES.test(scene.text)) return;
    const anteriores = [scenes[index - 1]?.text ?? "", scene.text].join(" ");
    if (!ANTECEDENTES.test(anteriores)) {
      issues.push({
        code: "orphan_pronoun",
        severity: "blocker",
        message: `Cena ${scene.order} usa pronome sem antecedente no proprio texto nem na cena anterior.`,
      });
    }
  });

  scenes.forEach((scene) => {
    if (!profile.visual.sceneBriefs[scene.purpose]) {
      issues.push({
        code: "missing_visual_brief",
        severity: "blocker",
        message: `Cena ${scene.order} usa o papel ${scene.purpose}, que nao tem brief visual definido na marca.`,
      });
    }
  });

  if (faceless && profile.guards.warnWhenTypesOnFaceless.includes(type)) {
    issues.push({
      code: "faceless_carrying_conversion",
      severity: "warning",
      message: `Item ${type.toUpperCase()} em formato sem apresentador: o CTA de ${type} converte melhor com rosto e voz da especialista.`,
    });
  }

  const lint = lintHealthText([texto, ...profile.tone.deliveryNotes].join(" "));
  lint.findings.forEach((finding) => {
    issues.push({ code: "claim_review", severity: finding.severity, message: finding.message });
  });

  return issues;
}

/**
 * Interrompe a gravacao quando o roteiro viola uma regra bloqueante da marca.
 * @param input roteiro em formacao
 * @returns os avisos nao bloqueantes, para registro no proprio roteiro
 */
export function assertScriptQuality(input: ScriptQualityInput): ScriptQualityIssue[] {
  const issues = checkScriptQuality(input);
  const blockers = issues.filter((issue) => issue.severity === "blocker");
  if (blockers.length) throw new Error(`Roteiro reprovado nas guardas: ${blockers.map((b) => b.message).join(" ")}`);
  return issues;
}
