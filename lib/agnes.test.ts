import assert from "node:assert/strict";
import test from "node:test";
import { generateAgnesImage } from "./agnes";

test("rejects empty Agnes prompts before calling the API", async () => {
  await assert.rejects(
    () => generateAgnesImage({ prompt: " ", aspectRatio: "16:9", outputName: "empty-prompt-test" }),
    /prompt e obrigatorio/,
  );
});

test("reports a readable missing Agnes API key error", async () => {
  const previousKey = process.env.AGNES_API_KEY;
  delete process.env.AGNES_API_KEY;

  try {
    await assert.rejects(
      () => generateAgnesImage({ prompt: "Teste visual", aspectRatio: "16:9", outputName: "missing-key-test" }),
      /AGNES_API_KEY nao definida no ambiente/,
    );
  } finally {
    if (previousKey === undefined) delete process.env.AGNES_API_KEY;
    else process.env.AGNES_API_KEY = previousKey;
  }
});
