import { hasFilledHoneypot, leadPayloadSchema, type ValidatedLead } from "./schema";

export interface LeadRecord extends Omit<ValidatedLead, "honeypot"> {
  consent_at: string;
  source: "landing_page";
}

export type InsertLead = (lead: LeadRecord) => Promise<void>;

export type LeadProcessingResult = {
  status: 200 | 400 | 500;
  response: { success: boolean };
  error?: unknown;
};

export async function processLeadSubmission(payload: unknown, insertLead: InsertLead): Promise<LeadProcessingResult> {
  if (hasFilledHoneypot(payload)) return { status: 200, response: { success: true } };

  const parsed = leadPayloadSchema.safeParse(payload);
  if (!parsed.success) return { status: 400, response: { success: false } };

  const lead = parsed.data;

  try {
    await insertLead({
      name: lead.name,
      email: lead.email,
      whatsapp: lead.whatsapp,
      consent: lead.consent,
      utm_source: lead.utm_source,
      utm_medium: lead.utm_medium,
      utm_campaign: lead.utm_campaign,
      utm_content: lead.utm_content,
      utm_term: lead.utm_term,
      landing_page: lead.landing_page,
      consent_at: new Date().toISOString(),
      source: "landing_page",
    });
    return { status: 200, response: { success: true } };
  } catch (error) {
    return { status: 500, response: { success: false }, error };
  }
}
