export type TextQualityFinding = {
  code: "mojibake" | "missing_portuguese_marker";
  message: string;
};

export type TextQualityResult = {
  ok: boolean;
  findings: TextQualityFinding[];
};

const mojibakePattern = /[\u00c2\u00c3][\u0080-\u00bf\u00a0-\u00bf]?|\ufffd/;
const portugueseMarkers = [/C\u00e1ssia/, /M\u00e9todo 3R/, /voc\u00ea/i, /observa\u00e7\u00e3o/i];

export function lintPortugueseTextQuality(text: string): TextQualityResult {
  const findings: TextQualityFinding[] = [];

  if (mojibakePattern.test(text)) {
    findings.push({
      code: "mojibake",
      message: "Texto contem sinais de mojibake/acentuacao corrompida antes do render.",
    });
  }

  if (!portugueseMarkers.some((pattern) => pattern.test(text))) {
    findings.push({
      code: "missing_portuguese_marker",
      message: "Texto nao contem marcadores esperados de portugues do Brasil/acento correto.",
    });
  }

  return { ok: findings.length === 0, findings };
}

export function assertPortugueseTextQuality(text: string, itemId: string): void {
  const result = lintPortugueseTextQuality(text);
  if (!result.ok) {
    const details = result.findings.map((finding) => `${finding.code}: ${finding.message}`).join("; ");
    throw new Error(`Text quality bloqueado para ${itemId}: ${details}`);
  }
}
