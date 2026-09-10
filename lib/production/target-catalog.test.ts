import assert from "node:assert/strict";
import test from "node:test";
import { avatarRotation, productionTargets, rotationOrder, assertActiveAvatarId, selectRotatedAvatar, selectRotatedTarget } from "./target-catalog";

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

test("avatar rotation stays on the active avatar while alternates are suspended", () => {
  assert.equal(avatarRotation.length, 1);
  assert.equal(selectRotatedAvatar(0), avatarRotation[0]);
  assert.equal(selectRotatedAvatar(1), avatarRotation[0]);
  assert.equal(selectRotatedAvatar(2), avatarRotation[0]);
  assert.equal(selectRotatedAvatar(3), avatarRotation[0]);
});
test("rejects suspended avatar IDs", () => {
  assert.throws(() => assertActiveAvatarId("11d8e4a4a373471c89fa911e69de13b5"), /Avatar suspenso/);
});