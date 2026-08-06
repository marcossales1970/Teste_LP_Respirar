export type AnalyticsEvent = "form_start" | "lead_submit" | "lead_success" | "lead_error";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function trackAnalyticsEvent(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;

  // Event names only: never attach name, email, WhatsApp or other personal data.
  window.dataLayer?.push({ event });
  window.dispatchEvent(new CustomEvent("method3r:analytics", { detail: { event } }));
}
