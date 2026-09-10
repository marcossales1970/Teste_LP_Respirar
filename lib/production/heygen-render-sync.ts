export type NormalizedHeyGenStatus = {
  state: "processing" | "completed" | "failed";
  videoUrl?: string;
  thumbnailUrl?: string;
  reason?: string;
};

export function normalizeHeyGenStatus(data: unknown): NormalizedHeyGenStatus {
  const value = data && typeof data === "object" ? data as Record<string, unknown> : {};
  const status = String(value.status ?? value.video_status ?? "").toLowerCase();
  const videoUrl = typeof value.video_url === "string" ? value.video_url : typeof value.videoUrl === "string" ? value.videoUrl : undefined;
  const thumbnailUrl = typeof value.thumbnail_url === "string" ? value.thumbnail_url : typeof value.thumbnailUrl === "string" ? value.thumbnailUrl : undefined;
  if (["completed", "complete", "success", "succeeded", "done"].includes(status)) return { state: "completed", videoUrl, thumbnailUrl };
  if (["failed", "failure", "error"].includes(status)) return { state: "failed", videoUrl, thumbnailUrl, reason: typeof value.error === "string" ? value.error : "HeyGen render failed." };
  return { state: "processing", videoUrl, thumbnailUrl };
}

export async function downloadRemoteAsset(url: string, destination: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Asset download failed: ${response.status}`);
  const { writeFile } = await import("node:fs/promises");
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
}