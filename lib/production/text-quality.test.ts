import assert from "node:assert/strict";
import test from "node:test";
import { lintPortugueseTextQuality } from "./text-quality";

test("accepts Brazilian Portuguese text with expected accents", () => {
  const result = lintPortugueseTextQuality("Eu sou Cássia Saito. No Método 3R, você começa pela observação.");

  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});

test("blocks mojibake before paid render", () => {
  const result = lintPortugueseTextQuality("Eu sou C\u00c3\u00a1ssia Saito. No M\u00c3\u00a9todo 3R.");

  assert.equal(result.ok, false);
  assert.equal(result.findings.some((finding) => finding.code === "mojibake"), true);
});
