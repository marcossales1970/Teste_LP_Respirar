import assert from "node:assert/strict";
import test from "node:test";
import { buildSceneVisualPrompt, missingAgnesConfig } from "./agnes-assets";
import type { ScriptPack } from "./script-pack";

const script: ScriptPack = {
  id: "launch-d01-v01",
  generatedAt: "2026-01-01T00:00:00.000Z",
  revision: 1,
  sourceContextPack: "producao/context-packs/launch-d01-v01.json",
  status: "approved",
  type: "alc",
  target: "autopercepcao-alc",
  durationSeconds: { min: 25, max: 40 },
  scenes: [
    {
      order: 1,
      purpose: "observacao",
      text: "Observe sua respiracao sem tentar mudar.",
      direction: "Plano medio.",
    },
  ],
  fullText: "Observe sua respiracao sem tentar mudar.",
  cta: "Observe.",
  deliveryNotes: [],
  prohibited: [],
  nextGate: "heygen_render_preparation",
};

test("reports missing Agnes API key", () => {
  assert.deepEqual(missingAgnesConfig({ apiKey: undefined, apiUrl: "https://example.com", model: "agnes" }), [
    "AGNES_API_KEY",
  ]);
  assert.deepEqual(missingAgnesConfig({ apiKey: "secret", apiUrl: "https://example.com", model: "agnes" }), []);
});

test("builds safe Agnes prompt from an approved script scene", () => {
  const prompt = buildSceneVisualPrompt(script, script.scenes[0]);

  assert.match(prompt, /Método 3R/);
  assert.match(prompt, /Plano medio/);
  assert.doesNotMatch(prompt, /Observe sua respiracao/);
  assert.match(prompt, /Do not render any spoken words/);
  assert.match(prompt, /Do not show hands covering the mouth or nose/);
  assert.match(prompt, /Avoid: text, letters, logos/);
  assert.match(prompt, /Target: autopercepcao-alc/);
});
