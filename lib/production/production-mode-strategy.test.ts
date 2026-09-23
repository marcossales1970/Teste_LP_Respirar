import assert from "node:assert/strict";
import test from "node:test";
import { approvedRenderStepLabel, effectiveProductionMode, productionModeSourceText, recommendedProductionModeForType, renderStageLabel } from "./production-mode-strategy";

test("recommends production modes by editorial function", () => {
  assert.equal(recommendedProductionModeForType("alc").mode, "agnes_video");
  assert.equal(recommendedProductionModeForType("aut").mode, "avatar");
  assert.equal(recommendedProductionModeForType("pro").mode, "avatar");
});

test("uses strategic default for automatic calendar items", () => {
  assert.equal(effectiveProductionMode({ type: "alc", production_mode: "avatar", production_mode_source: "auto" }), "agnes_video");
  assert.equal(productionModeSourceText({ type: "alc", production_mode: "avatar", production_mode_source: "auto" }), "Agnes para atencao");
});

test("keeps manual overrides locked", () => {
  assert.equal(effectiveProductionMode({ type: "alc", production_mode: "avatar", production_mode_source: "manual" }), "avatar");
  assert.equal(effectiveProductionMode({ type: "aut", production_mode: "agnes_animation", production_mode_locked: true }), "agnes_animation");
  assert.equal(productionModeSourceText({ type: "aut", production_mode: "agnes_animation", production_mode_locked: true }), "Escolha manual");
});

test("names the render step in the vocabulary of the mode", () => {
  // Alcance entrega formato sem apresentador: quem produz a peca e o Agnes, e o portao de
  // modo recusa enviar a apresentadora. O rotulo precisa dizer o mesmo que o portao faz.
  assert.equal(renderStageLabel("agnes_video"), "Agnes");
  assert.equal(renderStageLabel("agnes_animation"), "Agnes");
  assert.equal(renderStageLabel("avatar"), "HeyGen");

  assert.equal(approvedRenderStepLabel("agnes_video"), "Gerar assets no Agnes");
  assert.equal(approvedRenderStepLabel("agnes_animation"), "Gerar assets no Agnes");
  assert.equal(approvedRenderStepLabel("avatar"), "Preparar renderização HeyGen");
});
