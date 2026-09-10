import assert from "node:assert/strict";
import test from "node:test";
import { validatePublicationManifest, type PublicationManifest } from "./publication-contract";

const validManifest: PublicationManifest = {
  version: 1, project: "piloto-metodo3r", brand: "Metodo 3R", presenter: "Cassia Saito", language: "pt-BR",
  generatedAt: "2026-09-10T00:00:00.000Z", humanGate: "required_before_publish",
  items: [{ id: "launch-d01-v02", type: "alc", title: "suspiro-ar-alc", status: "approved_for_packaging",
    selectedImage: "aprovados/launch-d01-v02/launch-d01-v02.jpg", alternateImages: [], video: "aprovados/launch-d01-v02/launch-d01-v02.mp4",
    qaNotes: ["Revisado por humano."], avatarId: "avatar-a", heygenVideoId: "video-a", durationSeconds: 30 }],
};

test("accepts approved publication manifests", () => assert.equal(validatePublicationManifest(validManifest).ok, true));
test("rejects raw working paths", () => {
  const result = validatePublicationManifest({ ...validManifest, items: [{ ...validManifest.items[0]!, selectedImage: "../imagens/source.png" }] });
  assert.equal(result.ok, false); assert.match(result.errors.join("\n"), /aprovados/);
});
test("requires human review notes", () => {
  const result = validatePublicationManifest({ ...validManifest, items: [{ ...validManifest.items[0]!, qaNotes: [] }] });
  assert.equal(result.ok, false); assert.match(result.errors.join("\n"), /qaNotes/);
});
test("rejects five-second logo-only media", () => {
  const result = validatePublicationManifest({ ...validManifest, items: [{ ...validManifest.items[0]!, durationSeconds: 5 }] });
  assert.equal(result.ok, false); assert.match(result.errors.join("\n"), /at least 25/);
});