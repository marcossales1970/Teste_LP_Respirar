import type { ScriptPack } from "./script-pack";

export type RenderArtifact = {
  sourceVideoId: string;
  localPath: string;
  thumbnailPath?: string;
  durationSeconds: number;
  width: number;
  height: number;
  downloadedAt: string;
};

export function validateRenderArtifact(
  script: Pick<ScriptPack, "id" | "avatarId" | "durationSeconds">,
  artifact: RenderArtifact,
): string[] {
  const errors: string[] = [];
  if (!script.avatarId) errors.push(`${script.id}: avatarId is required before render completion.`);
  if (!artifact.sourceVideoId) errors.push(`${script.id}: sourceVideoId is required.`);
  if (!artifact.localPath.startsWith("producao/renders/media/")) errors.push(`${script.id}: localPath must stay inside producao/renders/media/.`);
  if (artifact.durationSeconds < script.durationSeconds.min || artifact.durationSeconds > script.durationSeconds.max) {
    errors.push(`${script.id}: duration ${artifact.durationSeconds}s must be between ${script.durationSeconds.min}s and ${script.durationSeconds.max}s.`);
  }
  if (artifact.width !== 1080 || artifact.height !== 1920) errors.push(`${script.id}: render dimensions must be 1080x1920.`);
  return errors;
}

export function assertRenderArtifact(script: Pick<ScriptPack, "id" | "avatarId" | "durationSeconds">, artifact: RenderArtifact): void {
  const errors = validateRenderArtifact(script, artifact);
  if (errors.length) throw new Error(`Render artifact contract violation:\n${errors.join("\n")}`);
}