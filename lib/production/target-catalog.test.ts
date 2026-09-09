import assert from "node:assert/strict";
import test from "node:test";
import { productionTargets, rotationOrder, selectRotatedTarget } from "./target-catalog";

test("catalog exposes 36 Metodo 3R targets", () => {
  assert.equal(productionTargets.length, 36);
  assert.equal(productionTargets.filter((target) => target.type === "alc").length, 12);
  assert.equal(productionTargets.filter((target) => target.type === "aut").length, 12);
  assert.equal(productionTargets.filter((target) => target.type === "pro").length, 12);
});

test("rotation follows alc, aut, pro", () => {
  assert.deepEqual(rotationOrder, ["alc", "aut", "pro"]);
  assert.equal(selectRotatedTarget("tecnica-generica", 0)?.id, "tecnica-generica-alc");
  assert.equal(selectRotatedTarget("tecnica-generica", 1)?.id, "tecnica-generica-aut");
  assert.equal(selectRotatedTarget("tecnica-generica", 2)?.id, "tecnica-generica-pro");
  assert.equal(selectRotatedTarget("tecnica-generica", 3)?.id, "tecnica-generica-alc");
});
