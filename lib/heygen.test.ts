import assert from "node:assert/strict";
import test from "node:test";
import { canSubmitPaidHeyGenRender, maskIdentifier } from "./heygen";

test("blocks paid HeyGen render when API wallet is below threshold", () => {
  assert.equal(canSubmitPaidHeyGenRender(0.02, 1), false);
  assert.equal(canSubmitPaidHeyGenRender(null, 1), false);
  assert.equal(canSubmitPaidHeyGenRender(1, 1), true);
  assert.equal(canSubmitPaidHeyGenRender(2.5, 1), true);
});

test("masks HeyGen identifiers before display", () => {
  assert.equal(maskIdentifier("11d8e4a4a373471c89fa911e69de13b5"), "11d8e4...13b5");
  assert.equal(maskIdentifier(""), "nao configurado");
});
