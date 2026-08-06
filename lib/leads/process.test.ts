import assert from "node:assert/strict";
import test from "node:test";
import { canSubmitLead } from "./form-state";
import { processLeadSubmission, type LeadRecord } from "./process";

const validPayload = {
  name: "  Cássia   Saito  ", email: " CASSIA@EXAMPLE.COM ", whatsapp: "+55 (11) 98439-0516", consent: true,
  honeypot: "", utm_source: "google", utm_medium: "cpc", utm_campaign: "respiracao",
  utm_content: null, utm_term: null, landing_page: "https://example.com/",
};

test("accepts and normalizes a valid lead", async () => {
  let inserted: LeadRecord | undefined;
  const result = await processLeadSubmission(validPayload, async (lead) => { inserted = lead; });
  assert.equal(result.status, 200);
  assert.deepEqual(result.response, { success: true });
  assert.equal(inserted?.name, "Cássia Saito");
  assert.equal(inserted?.email, "cassia@example.com");
  assert.equal(inserted?.whatsapp, "5511984390516");
  assert.equal(inserted?.consent, true);
  assert.ok(inserted?.consent_at);
});

for (const [name, changes] of [
  ["invalid email", { email: "not-an-email" }], ["invalid WhatsApp", { whatsapp: "123" }],
  ["empty name", { name: "" }], ["missing consent", { consent: false }],
] as const) {
  test(`rejects ${name}`, async () => {
    let calls = 0;
    const result = await processLeadSubmission({ ...validPayload, ...changes }, async () => { calls += 1; });
    assert.equal(result.status, 400);
    assert.equal(calls, 0);
  });
}

test("silently accepts a filled honeypot without inserting", async () => {
  let calls = 0;
  const result = await processLeadSubmission({ ...validPayload, honeypot: "spam" }, async () => { calls += 1; });
  assert.equal(result.status, 200);
  assert.deepEqual(result.response, { success: true });
  assert.equal(calls, 0);
});

test("returns a safe internal error when the database fails", async () => {
  const result = await processLeadSubmission(validPayload, async () => { throw new Error("database detail"); });
  assert.equal(result.status, 500);
  assert.deepEqual(result.response, { success: false });
  assert.ok(result.error instanceof Error);
  assert.equal(JSON.stringify(result.response).includes("database detail"), false);
});

test("blocks a second submit while the first request is loading", () => {
  assert.equal(canSubmitLead("idle"), true);
  assert.equal(canSubmitLead("loading"), false);
  assert.equal(canSubmitLead("error"), true);
});
