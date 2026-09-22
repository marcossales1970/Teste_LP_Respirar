import assert from "node:assert/strict";
import test from "node:test";
import { getBrandCatalog } from "./brand-profile";
import { assertScriptQuality, checkScriptQuality } from "./script-guards";

const profile = getBrandCatalog().profile;
const base = {
  profile,
  type: "alc" as const,
  productionMode: "agnes_video",
  kind: "faceless" as const,
  pauta: "Um suspiro isolado não conta a história inteira",
};

test("blocks the presenter introduction in faceless formats", () => {
  const cenas = [
    { order: 1, purpose: "gancho", text: profile.presenter.introduction },
    { order: 2, purpose: "fechamento", text: "Observe a sua respiração hoje, sem tentar mudar nada." },
  ];
  const issues = checkScriptQuality({ ...base, scenes: cenas });

  assert.ok(issues.some((issue) => issue.code === "presenter_intro_in_faceless" && issue.severity === "blocker"));
});

test("allows the presenter introduction only in presenter formats", () => {
  const cenas = [
    { order: 1, purpose: "apresentacao", text: profile.presenter.introduction },
    { order: 2, purpose: "fechamento", text: "Salve este vídeo para voltar a essa observação quando precisar." },
  ];
  const issues = checkScriptQuality({ ...base, type: "aut", productionMode: "avatar", kind: "presenter", scenes: cenas });

  assert.equal(issues.filter((issue) => issue.code === "presenter_intro_in_faceless").length, 0);
});

test("blocks a closing that repeats the pauta", () => {
  const cenas = [
    { order: 1, purpose: "gancho", text: "Um suspiro isolado não conta a história inteira." },
    { order: 2, purpose: "fechamento", text: "Um sinal isolado não conta a história inteira." },
  ];
  const issues = checkScriptQuality({ ...base, scenes: cenas });

  assert.ok(issues.some((issue) => issue.code === "closing_repeats_pauta"));
});

test("blocks an orphan pronoun and accepts a named subject", () => {
  const orfao = checkScriptQuality({
    ...base,
    scenes: [
      { order: 1, purpose: "gancho", text: "Seus ombros sobem quando você respira?" },
      { order: 2, purpose: "fechamento", text: "Antes de corrigir, perceba como ela está agora." },
    ],
  });
  assert.ok(orfao.some((issue) => issue.code === "orphan_pronoun"));

  const nomeado = checkScriptQuality({
    ...base,
    scenes: [
      { order: 1, purpose: "gancho", text: "Seus ombros sobem quando você respira?" },
      { order: 2, purpose: "fechamento", text: "Antes de corrigir, perceba como a sua respiração está agora." },
    ],
  });
  assert.equal(nomeado.filter((issue) => issue.code === "orphan_pronoun").length, 0);
});

test("warns when a conversion item runs on a faceless format", () => {
  const issues = checkScriptQuality({
    ...base,
    type: "pro",
    scenes: [{ order: 1, purpose: "gancho", text: "Observe a sua respiração hoje, sem tentar mudar nada." }],
  });

  assert.ok(issues.some((issue) => issue.code === "faceless_carrying_conversion" && issue.severity === "warning"));
});

test("rejects a scene purpose without a visual brief", () => {
  assert.throws(
    () => assertScriptQuality({
      ...base,
      scenes: [{ order: 1, purpose: "papel-inexistente", text: "Observe a sua respiração hoje." }],
    }),
    /brief visual/,
  );
});
