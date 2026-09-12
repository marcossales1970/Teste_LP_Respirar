import assert from "node:assert/strict";
import test from "node:test";
import { buildHeyGenTemplateVariables, canSubmitPaidHeyGenRender, maskIdentifier, type HeyGenConfig } from "./heygen";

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
test("builds HeyGen template variables with pt-BR voice locale", () => {
  const config: HeyGenConfig = {
    apiKey: "key",
    avatarId: "avatar-1",
    voiceId: "voice-1",
    templateId: "template-1",
    apiUrl: "https://api.heygen.com",
    templateScriptVariable: "script",
    templateVoiceVariable: "voice",
    templateCharacterVariable: "avatar",
    voiceLocale: "pt-BR",
  };

  assert.deepEqual(buildHeyGenTemplateVariables({ script: "Olá, Cássia.", config }), {
    script: { name: "script", type: "text", properties: { content: "Olá, Cássia." } },
    voice: { name: "voice", type: "voice", properties: { voice_id: "voice-1", locale: "pt-BR" } },
    avatar: {
      name: "avatar",
      type: "character",
      properties: { character_id: "avatar-1", type: "avatar", preserve_rounded_corners: true },
    },
  });
});