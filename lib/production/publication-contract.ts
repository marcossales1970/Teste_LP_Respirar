export type PublicationManifestItem = {
  id: string;
  type: string;
  title: string;
  status: string;
  selectedImage: string | null;
  alternateImages: string[];
  video: string | null;
  qaNotes: string[];
  avatarId?: string;
  heygenVideoId?: string;
  durationSeconds?: number;
};

export type PublicationManifest = {
  version: number;
  project: string;
  brand: string;
  presenter: string;
  language: string;
  generatedAt: string;
  humanGate: string;
  items: PublicationManifestItem[];
};

export type PublicationContractValidation = { ok: boolean; errors: string[] };

/**
 * Portao humano que o manifesto declara: a publicacao nao sai sem aprovacao registrada.
 */
export const REQUIRED_HUMAN_GATE = "required_before_publish";

/**
 * Portao humano ja satisfeito, informado ao agendador no despacho.
 *
 * O manifesto sempre declara `REQUIRED_HUMAN_GATE`, porque o pipeline exige aprovacao
 * humana. O despacho so roda sobre o manifesto aprovado (`producao/aprovados/manifest.json`),
 * entao informa que a aprovacao ja aconteceu. A ponte do Metodo 3R cria rascunho ao receber
 * `required_before_publish` e agenda ao receber qualquer outro valor.
 */
export const SATISFIED_HUMAN_GATE = "approved_before_publish";

function assertApprovedPath(itemId: string, label: string, filePath: string | null, errors: string[]): void {
  if (!filePath) { errors.push(`${itemId}: ${label} is required.`); return; }
  if (!filePath.startsWith("aprovados/") || filePath.includes("..")) errors.push(`${itemId}: ${label} must stay inside aprovados/.`);
}

export function validatePublicationManifest(manifest: PublicationManifest): PublicationContractValidation {
  const errors: string[] = [];
  if (manifest.humanGate !== REQUIRED_HUMAN_GATE) errors.push("Manifest must require humanGate required_before_publish.");
  for (const item of manifest.items) {
    if (item.status !== "approved_for_packaging") errors.push(`${item.id}: status must be approved_for_packaging.`);
    assertApprovedPath(item.id, "selectedImage", item.selectedImage, errors);
    assertApprovedPath(item.id, "video", item.video, errors);
    item.alternateImages.forEach((image, index) => assertApprovedPath(item.id, `alternateImages[${index}]`, image, errors));
    if (!item.qaNotes.length) errors.push(`${item.id}: qaNotes must record human review.`);
    if (!item.avatarId || !item.heygenVideoId) errors.push(`${item.id}: avatarId and heygenVideoId are required.`);
    const durationSeconds = item.durationSeconds ?? 0;
    if (!Number.isFinite(durationSeconds) || durationSeconds < 25) errors.push(`${item.id}: durationSeconds must be at least 25.`);
  }
  return { ok: errors.length === 0, errors };
}

export function assertPublicationManifest(manifest: PublicationManifest): void {
  const validation = validatePublicationManifest(manifest);
  if (!validation.ok) throw new Error(`Publication contract violation:\n${validation.errors.join("\n")}`);
}