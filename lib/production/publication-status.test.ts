import assert from "node:assert/strict";
import test from "node:test";
import { publicationState } from "./publication-status";
import type { PublicationDispatchReceipt } from "./publication-dispatch";

function recibo(parcial: Partial<PublicationDispatchReceipt>): PublicationDispatchReceipt {
  return {
    id: "sonda-c3e15f3dba02",
    itemId: "launch-d01-v02",
    status: "sent",
    provider: "social-content-ai",
    idempotencyKey: "c3e15f3dba02",
    scheduledAt: "2026-10-23T12:00:00.000Z",
    timezone: "America/Sao_Paulo",
    platforms: ["instagram"],
    caption: "Legenda aprovada",
    manifestPath: "producao/aprovados/manifest.json",
    payloadPath: "publicacao/outbox/launch-d01-v02.json",
    createdAt: "2026-10-23T12:00:00.000Z",
    updatedAt: "2026-10-23T12:00:00.000Z",
    ...parcial,
  };
}

test("an item without a receipt has not been sent yet", () => {
  assert.equal(publicationState(null), "sem_envio");
});

test("a failed dispatch is reported as failed", () => {
  assert.equal(publicationState(recibo({ status: "failed", failureReason: "Social Content respondeu 422" })), "falhou");
});

test("what the scheduler says wins over what the dispatch recorded", () => {
  assert.equal(publicationState(recibo({ providerStatus: "published" })), "publicado");
  assert.equal(publicationState(recibo({ publishedAt: "2026-10-23T12:00:10.000Z" })), "publicado");
});

test("a dispatched post waiting for its time is scheduled", () => {
  assert.equal(publicationState(recibo({})), "agendado");
  assert.equal(publicationState(recibo({ providerStatus: "scheduled" })), "agendado");
});

test("a receipt written without a scheduler stays in the local outbox", () => {
  assert.equal(publicationState(recibo({ status: "queued", provider: "local-outbox" })), "na_fila");
});
