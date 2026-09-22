import assert from "node:assert/strict";
import test from "node:test";
import { aggregateLedgers, buildEffortLedger, summarizeStatusTime, type EffortLedger } from "./effort-ledger";

const item = {
  id: "launch-d03-v01", day: 3, slot: 1, phase: "descoberta", target: "nasal-oral-alc",
  type: "alc", publico: "nasal-oral", pauta: "Por onde você está respirando agora?", objetivo: "o",
  cta: "Observe", cta_policy: "non_commercial", source_base_files: [], restricoes: [],
  status: "render_submitted", priority: "high", production_mode: "agnes_video",
} as never;

const base = {
  item, brandId: "metodo3r", structureKind: "faceless", productionMode: "agnes_video",
  hasAuthoredCopy: true, metricNames: ["alcance", "retenção inicial"], now: "2026-09-22T12:00:00.000Z",
};

test("summarizes time per status and stops the clock on published", () => {
  const resumo = summarizeStatusTime(
    [
      { status: "planned", at: "2026-09-22T08:00:00.000Z" },
      { status: "script_ready", at: "2026-09-22T10:00:00.000Z" },
    ],
    "2026-09-22T08:00:00.000Z",
    "script_ready",
    "2026-09-22T12:00:00.000Z",
  );

  assert.equal(resumo.timeInStatusHours.planned, 2);
  assert.equal(resumo.timeInStatusHours.script_ready, 2);
  assert.equal(resumo.leadTimeHours, null, "sem publicacao, o lead time fica aberto");
});

test("measures lead time when the item reaches a final status", () => {
  const resumo = summarizeStatusTime(
    [
      { status: "planned", at: "2026-09-22T08:00:00.000Z" },
      { status: "published", at: "2026-09-22T20:00:00.000Z" },
    ],
    "2026-09-22T08:00:00.000Z",
    "published",
    "2026-09-23T08:00:00.000Z",
  );

  assert.equal(resumo.leadTimeHours, 12);
  assert.equal(resumo.timeInStatusHours.published, 0, "o cronometro para na publicacao");
});

test("marks the effort tier from the existence of authored copy", () => {
  const semCopy = buildEffortLedger({ ...base, hasAuthoredCopy: false }, null);
  const comCopy = buildEffortLedger(base, null);

  assert.equal(semCopy.effortTier, "padrao");
  assert.equal(comCopy.effortTier, "autoral");
  assert.deepEqual(Object.keys(comCopy.result), ["alcance", "retenção inicial"]);
});

test("preserves results already recorded by the operator", () => {
  const anterior = { ...buildEffortLedger(base, null), result: { alcance: 1200, "retenção inicial": 38 }, resultUpdatedAt: "2026-09-23T00:00:00.000Z" } as EffortLedger;
  const novo = buildEffortLedger({ ...base, now: "2026-09-24T12:00:00.000Z" }, anterior);

  assert.equal(novo.result.alcance, 1200);
  assert.equal(novo.resultUpdatedAt, "2026-09-23T00:00:00.000Z");
  assert.equal(novo.observedSince, anterior.observedSince, "a observacao comeca uma vez e nao reinicia");
});

test("aggregates the effort curve by tier, function and mode", () => {
  const um = buildEffortLedger(base, null);
  const dois = buildEffortLedger({ ...base, item: { ...(item as object), id: "outro" } as never, hasAuthoredCopy: false }, null);
  const grupos = aggregateLedgers([um, dois]);

  assert.equal(grupos.length, 2);
  assert.equal(grupos.find((grupo) => grupo.grupo.startsWith("autoral"))?.itens, 1);
  assert.equal(grupos.reduce((soma, grupo) => soma + grupo.itens, 0), 2);
});
