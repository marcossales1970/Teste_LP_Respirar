# InemaccBot and Metodo3R script review

Local repository research, 2026-09-17: `C:\Projetos\inemaccbot` and `C:\Projetos\Metodo3R`.

## Finding

InemaccBot had a human gate to review the complete script before moving to the next phase. It did not regenerate text from free-form editorial notes. `/refazer` retries failed phases; it does not interpret editorial feedback.

## InemaccBot evidence

- `src/fluxos/runtime.ts:403-424`: pauses after text and requests human review plus `/aprovar`.
- `src/fluxos/runtime.ts:565-635`: delivers the complete spoken script for review.
- `src/integracao/promoavatar.test.ts:215-238`: test confirms full-script delivery.
- `src/fluxos/runtime.ts:770-794`: `/aprovar` completes the waiting phase and queues the next one.
- `src/gateway/comandos-fluxo.ts:942-955` and `src/fluxos/runtime.ts:856-885`: `/refazer` only selects failed phases.

## Metodo3R finding and correction

`lib/production/script-pack.ts` used narrow deterministic rules to insert context. Previously, unrecognized feedback still incremented the revision while leaving the text unchanged. The dashboard incorrectly called every note incorporated.

Now a new revision is created only when scene text or direction changes. Unsupported notes remain in `pendingReviewNotes`, do not increment the revision, and block approval and HeyGen. Accent correction uses the existing local rules. No external call or paid credit is used.

## Remaining limitation

General editorial rewriting (for example, reducing repetition or reorganizing arguments) requires a configured text-generation provider, API contract, credentials, and cost policy. Metodo3R has no configured provider for this workflow, and InemaccBot did not provide that capability either.
