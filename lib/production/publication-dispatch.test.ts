import assert from "node:assert/strict";
import test from "node:test";
import { defaultPublicationCaption, defaultPublicationScheduleLocalValue, publicationDispatchIdempotencyKey, readSchedulerResponse, type PublicationDispatchRequest } from "./publication-dispatch";
import type { PublicationManifestItem } from "./publication-contract";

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
  assert.equal(defaultPublicationScheduleLocalValue({ day: 1, slot: 2 }, baseDate), "2026-09-17T18:00");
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
