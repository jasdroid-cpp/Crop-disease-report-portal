# Project memory

## Product intent & audience

- KrishiMitra: agricultural support portal for farmers — weather updates, seasonal crop calendars, fertilizer guides, crop disease library, problem reporting (5-step form with photo upload), expert consultation (expert reply flow).
- Secondary users: experts (reply to reports) and admins (dashboards for both roles exist).
- AI agent ("Ask KrishiMitra AI") added: floating green chat widget on every page with quick-suggestion chips; answers questions about crops, diseases, soils, fertilizers, sowing times, and routes users to relevant pages or the Report flow.

## Brand personality & voice

- Helpful, farmer-friendly, plain language; answers should point farmers to actionable next steps (right page, expert, or report form).

## Visual design & UX direction

- Vite + React SPA with Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`).
- AI chat: floating action button + chat window, suggested-question chips, grounded answers from the site's own knowledge base (crops, diseases, soils, fertilizers).

## Decisions, constraints & rationale

- AI agent uses a hybrid approach: secure server function proxies a real LLM when a secret `AI_API_KEY` is configured (database Secrets settings); otherwise falls back to a built-in farming knowledge engine — works immediately, auto-upgrades with no code changes.
- Database connection values may be missing in preview: app is built to start gracefully regardless — guides, search, filters work; login/reporting show clear messages instead of crashing. Auth, report submission, and tracking activate automatically once the database shows connected.
- Fixed: startup crash from missing DB env values; leftover icon classname issue; related-crops logic must match crop names (`Disease` has no `diseases` field); security-linter warning on signup trigger function closed.
- Data model known: `Disease` entities relate to crops by crop name.

## Open questions & assumptions

- Whether the user will add an `AI_API_KEY` secret to enable a live LLM (assumed yes eventually; fallback engine covers interim).
- Database connection status in preview environment is unconfirmed — auth/report persistence pending verification.
- Language of the UI for farmers (e.g., English only vs. regional languages) not yet clarified.