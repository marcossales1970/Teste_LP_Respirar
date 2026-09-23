import assert from "node:assert/strict";
import test from "node:test";
import { checkHeyGenGate } from "./render-gate";

test("blocks a faceless item from being rendered as the presenter", () => {
  const resultado = checkHeyGenGate({ type: "alc", productionMode: "agnes_video" });

  assert.equal(resultado.ok, false);
  assert.match(resultado.ok === false ? resultado.reason : "", /formato sem apresentador/);
});

test("blocks every faceless mode, not only the agnes video", () => {
  const formatos = ["agnes_video", "agnes_animation", "static_carousel"] as const;

  formatos.forEach((modo) => {
    assert.equal(checkHeyGenGate({ type: "alc", productionMode: modo }).ok, false, modo);
  });
});

test("allows an authority item planned with the presenter", () => {
  const resultado = checkHeyGenGate({ type: "aut", productionMode: "avatar", scriptStructureKind: "presenter" });

  assert.equal(resultado.ok, true);
  assert.equal(resultado.kind, "presenter");
});

test("allows a faceless plan that was deliberately switched to the avatar", () => {
  const resultado = checkHeyGenGate({
    type: "alc",
    productionMode: "avatar",
    productionModeSource: "manual",
    productionModeLocked: true,
    scriptStructureKind: "presenter",
  });

  assert.equal(resultado.ok, true);
});

test("blocks a script written for the faceless format even when the mode changed", () => {
  const resultado = checkHeyGenGate({
    type: "alc",
    productionMode: "avatar",
    productionModeSource: "manual",
    scriptStructureKind: "faceless",
  });

  assert.equal(resultado.ok, false);
  assert.match(resultado.ok === false ? resultado.reason : "", /regere o roteiro/);
});

test("falls back to the editorial function default when the mode is absent", () => {
  assert.equal(checkHeyGenGate({ type: "pro" }).ok, true);
  assert.equal(checkHeyGenGate({ type: "alc" }).ok, false);
});
