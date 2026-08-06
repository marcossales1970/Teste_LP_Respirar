import { NextResponse } from "next/server";
import { processLeadSubmission, type LeadRecord } from "../../../lib/leads/process";
import { createSupabaseAdminClient } from "../../../lib/supabase/server";

async function insertLead(lead: LeadRecord): Promise<void> {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("leads").insert(lead);
  if (error) throw error;
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  // Extension point for a server-side rate limiter without changing the form contract.
  const result = await processLeadSubmission(payload, insertLead);

  if (result.error) console.error("Lead persistence failed", result.error);
  return NextResponse.json(result.response, { status: result.status });
}
