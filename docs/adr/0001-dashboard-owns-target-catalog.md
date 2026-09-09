# ADR 0001: Dashboard owns the Metodo 3R target catalog

## Status

Accepted

## Context

The dashboard is the single operational entry point for Metodo 3R production. The `promoavatar3` project already contains a mature target catalog and rotation rule, but connecting to it at runtime would create a second operational owner.

## Decision

Import the canonical target catalog and rotation rule into the dashboard as internal production data.

The dashboard owns:

- 36 targets: 12 themes times `alc`, `aut`, and `pro`;
- the rotation order `alc -> aut -> pro`;
- trigger, closing rule, technical channel placeholder, and avatar id per target;
- Context Pack enrichment from that catalog.

## Imported Now

- Target ids, themes, editorial functions, triggers, closing rules, `CONFIG_REQUIRED` technical channel, and current Cassia avatar id.
- Rotation rule: `alc -> aut -> pro`.
- Dashboard language that treats script generation as internal dashboard work.

## Next Phase

- Full `VIDEO SPEC` generation.
- `## TIMELINE`, `## VISUAL INTENTS`, `## CTA`, `## HEALTH COMPLIANCE`, and `## VALIDATION`.
- Health lint before human approval.
- Agnes prompts by segment, without automatic image generation until the gate is stable.
- Reel engine integration as an isolated executor after the dashboard emits the expected contract.

## Deferred

- Runtime dependency on `promoavatar3`.
- Bot command interface.
- Automatic publication.
- Bulk import of Python reel scripts and templates.
- Paid or automatic HeyGen batch generation.

## Consequences

Future work should deepen the dashboard production package instead of adding `promoavatar3` as a parallel control surface. If a deferred item becomes necessary, import it behind a small dashboard-owned interface and keep human gates explicit.
