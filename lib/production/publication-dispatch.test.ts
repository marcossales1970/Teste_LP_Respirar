import assert from "node:assert/strict";
import test from "node:test";
import { defaultPublicationCaption, defaultPublicationScheduleLocalValue, publicationCaptionFor, publicationDispatchIdempotencyKey, publicationDispatchPayload, publicationPostsBase, publicationScheduledAtUtc, readSchedulerResponse, type PublicationDispatchRequest } from "./publication-dispatch";
import { REQUIRED_HUMAN_GATE, SATISFIED_HUMAN_GATE, validatePublicationManifest, type PublicationManifest, type PublicationManifestItem } from "./publication-contract";

const item: PublicationManifestItem = {
  id: "launch-d01-v02",
  type: "alc",
  title: "suspiro-ar-alc",
  status: "approved_for_packaging",
  selectedImage: "aprovados/launch-d01-v02/launch-d01-v02.jpg",
  alternateImages: [],
  video: "aprovados/launch-d01-v02/launch-d01-v02.mp4",
  qaNotes: ["Revisado por humano."],
  avatarId: "avatar-a",
  heygenVideoId: "video-a",
  durationSeconds: 30,
};

const request: PublicationDispatchRequest = {
  itemId: item.id,
  platforms: ["instagram", "youtube_shorts"],
  scheduledAt: "2026-09-16T09:00:00-03:00",
  timezone: "America/Sao_Paulo",
  caption: "Legenda aprovada",
};

test("builds stable idempotency keys for the same publication slot", () => {
  assert.equal(publicationDispatchIdempotencyKey(request, item), publicationDispatchIdempotencyKey({ ...request, platforms: [...request.platforms].reverse() }, item));
});

test("caption defaults to title and first human QA note", () => {
  assert.equal(defaultPublicationCaption(item), "suspiro-ar-alc\n\nRevisado por humano.");
});
test("builds editable local schedule defaults from calendar day and slot", () => {
  const baseDate = new Date("2026-09-16T10:30:00-03:00");

  assert.equal(defaultPublicationScheduleLocalValue({ day: 1, slot: 1 }, baseDate), "2026-09-17T09:00");
  assert.equal(defaultPublicationScheduleLocalValue({ day: 1, slot: 2 }, baseDate), "2026-09-17T13:00");
  assert.equal(defaultPublicationScheduleLocalValue({ day: 1, slot: 3 }, baseDate), "2026-09-17T18:00");
  assert.equal(defaultPublicationScheduleLocalValue({ day: 1, slot: 4 }, baseDate), "2026-09-17T21:00");
  assert.equal(defaultPublicationScheduleLocalValue({ day: 3, slot: 1 }, baseDate), "2026-09-19T09:00");
});

test("reads the scheduler response in snake_case, as the bridge answers", () => {
  const lido = readSchedulerResponse({
    id: "81ee0c9a-66c3-4a3a-ac99-4a57cf1a503a",
    post_id: "81ee0c9a-66c3-4a3a-ac99-4a57cf1a503a",
    status_url: "/api/v1/posts/81ee0c9a-66c3-4a3a-ac99-4a57cf1a503a",
  });

  assert.equal(lido.externalPostId, "81ee0c9a-66c3-4a3a-ac99-4a57cf1a503a");
  assert.equal(lido.externalStatusUrl, "/api/v1/posts/81ee0c9a-66c3-4a3a-ac99-4a57cf1a503a");
});

test("still reads a camelCase scheduler and derives the status url when absent", () => {
  const lido = readSchedulerResponse({ id: "abc", postId: "abc" });
  const soId = readSchedulerResponse({ id: "abc" });

  assert.equal(lido.externalPostId, "abc");
  assert.equal(soId.externalStatusUrl, "/api/v1/posts/abc");
});

test("dispatch tells the scheduler the human gate is satisfied, so it schedules instead of drafting", () => {
  const manifest: PublicationManifest = {
    version: 1,
    project: "metodo3r",
    brand: "metodo3r",
    presenter: "Cassia Saito",
    language: "pt-BR",
    generatedAt: "2026-09-10T00:00:00.000Z",
    humanGate: REQUIRED_HUMAN_GATE,
    items: [item],
  };

  const payload = publicationDispatchPayload(manifest, item, request, publicationDispatchIdempotencyKey(request, item));

  assert.equal(payload.humanGate, SATISFIED_HUMAN_GATE);
  assert.notEqual(payload.humanGate, REQUIRED_HUMAN_GATE);
  assert.equal(validatePublicationManifest(manifest).ok, true);
});

test("a changed caption gets a new idempotency key, because the bridge fingerprints the whole body", () => {
  const base = publicationDispatchIdempotencyKey(request, item);

  assert.equal(base, publicationDispatchIdempotencyKey({ ...request }, item));
  assert.notEqual(base, publicationDispatchIdempotencyKey({ ...request, caption: "Legenda revisada" }, item));
});

test("derives the posts base from the configured import endpoint", () => {
  assert.equal(publicationPostsBase("https://localhost:8443/api/v1/posts/imports/metodo3r/"), "https://localhost:8443/api/v1/posts/");
  assert.equal(publicationPostsBase("https://exemplo.test/webhook"), null);
});

test("converts the chosen local time to the UTC instant the scheduler expects", () => {
  assert.equal(publicationScheduledAtUtc("2026-10-23T09:00", "America/Sao_Paulo"), "2026-10-23T12:00:00.000Z");
  assert.equal(publicationScheduledAtUtc("2026-01-15T09:00", "America/New_York"), "2026-01-15T14:00:00.000Z");
  assert.equal(publicationScheduledAtUtc("2026-07-15T09:00", "America/New_York"), "2026-07-15T13:00:00.000Z");
  assert.equal(publicationScheduledAtUtc("2026-09-16T09:00:00-03:00", "America/Sao_Paulo"), "2026-09-16T12:00:00.000Z");
  assert.throws(() => publicationScheduledAtUtc("23/10/2026 09:00", "America/Sao_Paulo"));
});

test("the dispatched payload carries the UTC instant, not the local wall clock", () => {
  const manifest: PublicationManifest = {
    version: 1,
    project: "metodo3r",
    brand: "metodo3r",
    presenter: "Cassia Saito",
    language: "pt-BR",
    generatedAt: "2026-09-10T00:00:00.000Z",
    humanGate: REQUIRED_HUMAN_GATE,
    items: [item],
  };

  const payload = publicationDispatchPayload(manifest, item, { ...request, scheduledAt: "2026-10-23T09:00" }, "chave");
  const agendamento = (payload.schedule as { scheduledAt: string }).scheduledAt;

  assert.equal(agendamento, "2026-10-23T12:00:00.000Z");
  assert.notEqual(agendamento, "2026-10-23T09:00");
});

test("the publish form prefers the caption written in the script", () => {
  const doRoteiro = "Eu sou CÃ¡ssia Saito, especialista em IÃ´ga e Breathwork.";

  const hashtags = "\n\n#Metodo3R #RespiracaoConsciente #Autopercepcao";
  assert.equal(publicationCaptionFor(doRoteiro, item), doRoteiro + hashtags);
  assert.equal(publicationCaptionFor("   ", item), defaultPublicationCaption(item) + hashtags);
  assert.equal(publicationCaptionFor(null, item), defaultPublicationCaption(item) + hashtags);
});

test("the manifest label is internal: publishing it would leak a slug and a review note", () => {
  const rotulo = { title: "tecnica-generica-aut", qaNotes: ["VÃ­deo assistido integralmente e aprovado para agendamento."] };

  assert.match(defaultPublicationCaption(rotulo), /tecnica-generica-aut/);
  assert.equal(publicationCaptionFor("Legenda aprovada", rotulo), "Legenda aprovada");
});

test("rounds the fractional render duration the bridge refuses", () => {
  const manifest: PublicationManifest = {
    version: 1,
    project: "metodo3r",
    brand: "metodo3r",
    presenter: "Cassia Saito",
    language: "pt-BR",
    generatedAt: "2026-09-10T00:00:00.000Z",
    humanGate: REQUIRED_HUMAN_GATE,
    items: [{ ...item, durationSeconds: 30.92 }],
  };

  const payload = publicationDispatchPayload(manifest, { ...item, durationSeconds: 30.92 }, request, "chave");
  const enviado = (payload.item as { durationSeconds: number }).durationSeconds;

  assert.equal(enviado, 31);
  assert.equal(Number.isInteger(enviado), true);
});


