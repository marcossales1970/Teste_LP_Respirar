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

function assertApprovedPath(itemId: string, label: string, filePath: string | null, errors: string[]): void {
  if (!filePath) { errors.push(`${itemId}: ${label} is required.`); return; }
  if (!filePath.startsWith("aprovados/") || filePath.includes("..")) errors.push(`${itemId}: ${label} must stay inside aprovados/.`);
}

export function validatePublicationManifest(manifest: PublicationManifest): PublicationContractValidation {
  const errors: string[] = [];
  if (manifest.humanGate !== "required_before_publish") errors.push("Manifest must require humanGate required_before_publish.");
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