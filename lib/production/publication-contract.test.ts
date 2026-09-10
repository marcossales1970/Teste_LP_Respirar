import assert from "node:assert/strict";
import test from "node:test";
import { validatePublicationManifest, type PublicationManifest } from "./publication-contract";

const validManifest: PublicationManifest = {
  version: 1,
  project: "piloto-metodo3r",
  brand: "Metodo 3R",
  presenter: "Cassia Saito",
  language: "pt-BR",
  generatedAt: "2026-09-10T00:00:00.000Z",
  humanGate: "required_before_publish",
  items: [
    {
      id: "metodo3r-alc",
      type: "alc",
      title: "Respirar fundo nem sempre resolve",
      status: "approved_for_packaging",
      selectedImage: "aprovados/metodo3r-alc/metodo3r-alc-v2.png",
      alternateImages: [],
      video: "aprovados/metodo3r-alc/metodo3r-video1.mp4",
      qaNotes: ["Revisado por humano."],
    },
  ],
};

test("accepts approved publication manifests", () => {
  assert.equal(validatePublicationManifest(validManifest).ok, true);
});

test("rejects raw working paths", () => {
  const result = validatePublicationManifest({
    ...validManifest,
    items: [{ ...validManifest.items[0]!, selectedImage: "../imagens/metodo3r-alc-v2.png" }],
  });

  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /aprovados/);
});

test("requires human review notes", () => {
  const result = validatePublicationManifest({
    ...validManifest,
    items: [{ ...validManifest.items[0]!, qaNotes: [] }],
  });

  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /qaNotes/);
});
