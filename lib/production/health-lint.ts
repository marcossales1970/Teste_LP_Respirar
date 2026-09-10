import type { ScriptPack } from './script-pack';

export type HealthLintFinding = {
  code: 'clinical_claim' | 'diagnosis' | 'prescription' | 'urgency' | 'guarantee' | 'missing_disclaimer';
  severity: 'blocker' | 'warning';
  message: string;
};

export type HealthLintResult = {
  ok: boolean;
  findings: HealthLintFinding[];
};

const rules: Array<{
  code: HealthLintFinding['code'];
  severity: HealthLintFinding['severity'];
  pattern: RegExp;
  message: string;
}> = [
  {
    code: 'clinical_claim',
    severity: 'blocker',
    pattern: /\b(cura|curar|trata|tratar|tratamento|elimina|eliminar|resolve|resolver)\b/i,
    message: 'Evite promessa clinica, cura, tratamento ou resolucao garantida.',
  },
  {
    code: 'diagnosis',
    severity: 'blocker',
    pattern: /\b(diagnostico|diagnosticar|detecta|detectar|identifica doenca|prova que voce tem)\b/i,
    message: 'O conteudo nao pode sugerir diagnostico ou deteccao de doenca.',
  },
  {
    code: 'prescription',
    severity: 'blocker',
    pattern: /\b(deve fazer|precisa fazer|faca este exercicio|prescricao|prescrever)\b/i,
    message: 'Troque prescricao direta por convite de observacao ou orientacao geral.',
  },
  {
    code: 'urgency',
    severity: 'warning',
    pattern: /\b(agora ou nunca|urgente|nao perca|ultimas vagas|so hoje)\b/i,
    message: 'Evite urgencia artificial no conteudo de saude.',
  },
  {
    code: 'guarantee',
    severity: 'blocker',
    pattern: /\b(garantido|garantia de resultado|resultado certo|funciona para todos)\b/i,
    message: 'Remova garantia de resultado.',
  },
];

const safetyAnchors = [/\bobservar\b/i, /\bperceber\b/i, /\bcontexto\b/i, /\bavaliacao individual\b/i, /\bprofissional\b/i];

export function lintHealthText(text: string): HealthLintResult {
  const findings = rules
    .filter((rule) => rule.pattern.test(text))
    .map(({ code, severity, message }) => ({ code, severity, message }));

  if (!safetyAnchors.some((pattern) => pattern.test(text))) {
    findings.push({
      code: 'missing_disclaimer',
      severity: 'warning',
      message: 'Inclua ancoragem educativa: observacao, contexto, avaliacao individual ou acompanhamento profissional.',
    });
  }

  return { ok: findings.every((finding) => finding.severity !== 'blocker'), findings };
}

export function lintScriptHealth(script: ScriptPack): HealthLintResult {
  return lintHealthText([script.fullText, script.cta, ...script.deliveryNotes, ...script.prohibited].join(' '));
}
