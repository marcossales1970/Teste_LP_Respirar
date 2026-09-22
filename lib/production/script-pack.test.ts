import assert from "node:assert/strict";
import test from "node:test";
import { buildManualScriptRevision, buildRevisedScript, buildScriptPack, restorePortugueseAccents, type ScriptPack } from "./script-pack";

const baseScript: ScriptPack = {
  id: "launch-d01-v01",
  generatedAt: "2026-01-01T00:00:00.000Z",
  revision: 1,
  sourceContextPack: "producao/context-packs/launch-d01-v01.json",
  status: "changes_requested",
  type: "alc",
  target: "autopercepcao-alc",
  avatarId: "avatar-1",
  durationSeconds: { min: 25, max: 40 },
  scenes: [
    { order: 1, purpose: "apresentacao", text: "Eu sou Cassia Saito.", direction: "Plano medio." },
    { order: 2, purpose: "identificacao", text: "Voce ja observou sua respiracao?", direction: "Tom curioso." },
    { order: 3, purpose: "fechamento", text: "O contexto importa.", direction: "Encerrar com calma." },
  ],
  fullText: "Eu sou Cassia Saito. Voce ja observou sua respiracao? O contexto importa.",
  cta: "Observe",
  deliveryNotes: [],
  prohibited: [],
  nextGate: "human_script_review",
  reviewNotes: [],
};

test("applies profile-context feedback to a new script revision", () => {
  const revised = buildRevisedScript(baseScript, "incluir uma explicacao mais clara para quem chegou ao perfil");

  assert.equal(revised.revision, 2);
  assert.equal(revised.status, "awaiting_human_review");
  assert.match(revised.fullText, /Se você está chegando agora ao perfil/);
  assert.equal(revised.scenes[2]?.purpose, "contexto");
  assert.deepEqual(revised.reviewNotes, ["incluir uma explicacao mais clara para quem chegou ao perfil"]);
});

test("preserves Portuguese accents in generated scripts", () => {
  const pack = {
    id: "accent-test",
    type: "alc",
    target: "autopercepcao-alc",
    avatarId: "avatar-1",
    pauta: "Voce ja observou sua respiracao?",
    cta: "Observe",
    proibido: [],
  } as never;
  const script = buildScriptPack(pack);

  assert.match(script.fullText, /Você já observou sua respiração/);
  assert.equal(restorePortugueseAccents("saude, comeco, observacao, tambem"), "saúde, começo, observação, também");
});

test("keeps unsupported feedback pending without creating a false script revision", () => {
  const note = "The script is repetitive and too long.";
  const revised = buildRevisedScript(baseScript, note);

  assert.equal(revised.revision, baseScript.revision);
  assert.equal(revised.status, "changes_requested");
  assert.equal(revised.fullText, baseScript.fullText);
  assert.deepEqual(revised.pendingReviewNotes, [note]);
  assert.deepEqual(revised.reviewNotes, [note]);
});

test("applies accent correction feedback only when the script text changes", () => {
  const revised = buildRevisedScript(baseScript, "sem acentuacao");

  assert.equal(revised.revision, baseScript.revision + 1);
  assert.equal(revised.status, "awaiting_human_review");
  assert.notEqual(revised.fullText, baseScript.fullText);
  assert.deepEqual(revised.pendingReviewNotes, []);
});


test("creates a manual revision and clears pending feedback after the operator edits a scene", () => {
  const script = {
    ...baseScript,
    pendingReviewNotes: ["Reduzir repeticao e encurtar o roteiro."],
  };
  const edits = script.scenes.map((scene) => ({
    order: scene.order,
    text: scene.order === 2 ? "Observe sua respiracao agora." : scene.text,
    direction: scene.direction,
  }));

  const revised = buildManualScriptRevision(script, edits);

  assert.equal(revised.revision, 2);
  assert.equal(revised.status, "awaiting_human_review");
  assert.equal(revised.scenes[1]?.text, "Observe sua respiracao agora.");
  assert.equal(revised.fullText, "Eu sou Cassia Saito. Observe sua respiracao agora. O contexto importa.");
  assert.deepEqual(revised.pendingReviewNotes, []);
});

test("rejects a manual revision that does not change the script", () => {
  const edits = baseScript.scenes.map(({ order, text, direction }) => ({ order, text, direction }));

  assert.throws(
    () => buildManualScriptRevision(baseScript, edits),
    /Edite ao menos uma cena/,
  );
});

test("closes the spoken sentence when the pauta has no terminal punctuation", () => {
  const pack = {
    id: "punctuation-test",
    type: "alc",
    target: "autopercepcao-alc",
    avatarId: "avatar-1",
    pauta: "Um suspiro isolado nao conta a historia inteira",
    cta: "Observe",
    proibido: [],
  } as never;
  const script = buildScriptPack(pack);

  assert.equal(script.scenes[1]?.text, "Um suspiro isolado não conta a história inteira.");
  assert.match(script.fullText, /inteira\. Antes de tentar corrigir/);
});
