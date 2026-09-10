import assert from "node:assert/strict";
import test from "node:test";
import { validateRenderArtifact, type RenderArtifact } from "./render-artifact";

const script = {
  id: "launch-d01-v02",
  avatarId: "avatar-a",
  durationSeconds: { min: 25, max: 40 },
};

function artifact(durationSeconds: number): RenderArtifact {
  return {
    sourceVideoId: "heygen-video-1",
    localPath: "producao/renders/media/launch-d01-v02.mp4",
    durationSeconds,
    width: 1080,
    height: 1920,
    downloadedAt: "2026-09-10T00:00:00.000Z",
  };
}

test("rejects a logo-only five-second render", () => {
  const errors = validateRenderArtifact(script, artifact(5));
  assert.match(errors.join("\n"), /duration 5s must be between 25s and 40s/);
});

test("accepts a complete render inside the script duration contract", () => {
  assert.deepEqual(validateRenderArtifact(script, artifact(32)), []);
});

test("requires an explicit avatar and canonical media path", () => {
  const errors = validateRenderArtifact(
    { ...script, avatarId: undefined },
    { ...artifact(32), localPath: "aprovados/video.mp4" },
  );
  assert.equal(errors.length, 2);
});
