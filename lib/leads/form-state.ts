export type LeadFormState = "idle" | "loading" | "success" | "error";

export function canSubmitLead(state: LeadFormState): boolean {
  return state !== "loading";
}
