"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { trackAnalyticsEvent } from "../lib/analytics";
import { canSubmitLead, type LeadFormState } from "../lib/leads/form-state";
import { visibleLeadSchema } from "../lib/leads/schema";

type UtmKey = "utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term";
type Attribution = Record<UtmKey, string | null> & { landing_page: string };

const utmKeys: UtmKey[] = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const attributionKey = "method3r_lead_attribution";
const errorMessage = "Não foi possível enviar seus dados agora. Tente novamente em alguns instantes.";

function captureAttribution(): Attribution {
  const url = new URL(window.location.href);
  const current = Object.fromEntries(utmKeys.map((key) => [key, url.searchParams.get(key)])) as Record<UtmKey, string | null>;
  const landingPage = `${url.origin}${url.pathname}`;

  try {
    const stored = JSON.parse(sessionStorage.getItem(attributionKey) ?? "null") as Partial<Attribution> | null;
    const attribution = {
      ...Object.fromEntries(utmKeys.map((key) => [key, current[key] ?? stored?.[key] ?? null])),
      landing_page: stored?.landing_page ?? landingPage,
    } as Attribution;
    sessionStorage.setItem(attributionKey, JSON.stringify(attribution));
    return attribution;
  } catch {
    return { ...current, landing_page: landingPage };
  }
}

export function LeadForm() {
  const [state, setState] = useState<LeadFormState>("idle");
  const started = useRef(false);

  useEffect(() => { captureAttribution(); }, []);

  function trackStart() {
    if (started.current) return;
    started.current = true;
    trackAnalyticsEvent("form_start");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitLead(state)) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const visibleData = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      whatsapp: String(data.get("whatsapp") ?? ""),
      consent: data.get("consent") === "yes",
    };

    if (!visibleLeadSchema.safeParse(visibleData).success) {
      setState("error");
      trackAnalyticsEvent("lead_error");
      return;
    }

    setState("loading");
    trackAnalyticsEvent("lead_submit");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...visibleData,
          honeypot: String(data.get("honeypot") ?? ""),
          ...captureAttribution(),
        }),
      });

      if (!response.ok) throw new Error("Lead request failed");

      setState("success");
      form.reset();
      trackAnalyticsEvent("lead_success");
    } catch {
      setState("error");
      trackAnalyticsEvent("lead_error");
    }
  }

  if (state === "success") return <div className="form-success" role="status"><span aria-hidden="true">✓</span><h3>Obrigado!</h3><p>Obrigado! Seus dados foram recebidos. Em breve entraremos em contato para explicar como funciona a avaliação.</p></div>;

  return <form className="lead-form" onSubmit={submit} onFocusCapture={trackStart} noValidate>
    <label>Nome<input name="name" autoComplete="name" placeholder="Seu nome" required minLength={2} maxLength={120} /></label>
    <label>WhatsApp<input name="whatsapp" autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000" required minLength={10} maxLength={20} /></label>
    <label>E-mail<input name="email" autoComplete="email" type="email" inputMode="email" placeholder="seuemail@exemplo.com" required maxLength={254} /></label>
    <label className="honeypot-field" aria-hidden="true">Não preencha este campo<input name="honeypot" type="text" tabIndex={-1} autoComplete="off" /></label>
    <label className="consent"><input name="consent" type="checkbox" value="yes" required /><span>Concordo em receber contato sobre a avaliação respiratória e informações relacionadas ao atendimento.</span></label>
    <button className="button button-primary form-button" disabled={state === "loading"} aria-busy={state === "loading"}>{state === "loading" ? "Enviando…" : "Quero receber as informações"}</button>
    {state === "error" && <p className="form-error" role="alert">{errorMessage}</p>}
    <p className="privacy-note"><span aria-hidden="true">●</span> Seus dados serão utilizados apenas para contato sobre o atendimento.</p>
  </form>;
}
