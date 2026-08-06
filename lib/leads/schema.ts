import { z } from "zod";

const optionalTrackingField = z.preprocess(
  (value) => typeof value === "string" && value.trim() ? value.trim() : null,
  z.string().max(200).nullable(),
);

export const visibleLeadSchema = z.object({
  name: z.string().trim().min(2).max(120).transform((value) => value.replace(/\s+/g, " ")),
  email: z.string().trim().toLowerCase().email().max(254),
  whatsapp: z.string().transform((value) => value.replace(/\D/g, "")).pipe(z.string().min(10).max(13)),
  consent: z.literal(true),
});

export const leadPayloadSchema = visibleLeadSchema.extend({
  honeypot: z.string().max(200).optional().default(""),
  utm_source: optionalTrackingField,
  utm_medium: optionalTrackingField,
  utm_campaign: optionalTrackingField,
  utm_content: optionalTrackingField,
  utm_term: optionalTrackingField,
  landing_page: z.string().trim().url().max(2048),
});

export type LeadPayload = z.input<typeof leadPayloadSchema>;
export type ValidatedLead = z.output<typeof leadPayloadSchema>;

export function hasFilledHoneypot(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const value = (payload as Record<string, unknown>).honeypot;
  return typeof value === "string" && value.trim().length > 0;
}
