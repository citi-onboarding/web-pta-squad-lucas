## Context

- `develop` (106e9e3) has no sign-in, identity, role menu or route guard. Those arrive with F01 (`S1-04-auth-roles`, not merged). There, `src/app/role-access.ts` already lists "Contratos e avisos" at `/contratos` for the manager role, rendered by a placeholder page. This change only adds the page itself; the role restriction is the last task group.
- The API client is injected (`ApiClient`), responses are validated with Zod at the feature endpoint, and dates must not be parsed ambiguously (see `AGENTS.md`). `src/features/example` shows the layering: `types`, `api`, `queries`, `components`.
- The backend returns dates as `YYYY-MM-DD` and the status as a code. The reference day is computed by the backend in America/Recife.

## Goals / Non-Goals

**Goals:**

- A single page at `/contratos` backed by one TanStack Query read.
- Text, legend and date formatting owned by the web; no date or status computation.

**Non-Goals:**

- Filters, pagination, sorting controls, contract registration (F20), notices inbox (F22).
- Sharing the F01 failure-reason helper (see decision 5).

## Decisions

1. **Feature `contracts`.** `src/features/contracts/{types,api,queries,components,lib}`, named after the capability. The route element lives in `src/app/routes` and only composes the feature. Alternative: put everything under `src/app`; rejected because routing composition is the only app-level concern.
2. **Schema at the boundary.** `types/contract.ts` defines the item and list schemas. `status.kind` is a Zod enum of the four codes, so an unknown code is a contract error and the page shows the server error message instead of guessing a text. `daysUntilDeadline` is validated but not displayed. Dates use a `YYYY-MM-DD` pattern plus a calendar check through `parseWallClock(`${date}T00:00:00`)`, so an invalid date such as `2026-02-30` is a contract error. Alternative: `z.string()` without checks; rejected by the boundary-validation rule.
3. **Date formatting by string, never through `Date`.** A pure helper turns `YYYY-MM-DD` into `DD/MM/AAAA` by splitting the validated string. `new Date("YYYY-MM-DD")` is UTC midnight and shows the previous day in Brazil. Tests run with a negative-offset and a positive-offset `TZ`. Alternative: `Intl.DateTimeFormat` with `timeZone: "UTC"`; rejected as indirection for a split.
4. **Status text lives in the web.** A pure helper maps `status.kind` and `noticeDeadline` to the text; the legend is a static list of the four statuses with their meaning (RN-11 wording: "Avisar até" means 30 days or less to the notice deadline). The 30-day figure in the legend is fixed copy, accepted by João (2026-11-28); the threshold itself stays in the backend. Status is conveyed by text plus a badge, not by color alone.
5. **Failure messages local to the feature.** Two reasons ("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente." and "O servidor não conseguiu responder corretamente. Tente novamente em instantes."), same wording as sign-in, prefixed by "Não foi possível carregar os contratos.". `getFailureReason` lives in `features/auth` on F01 and a feature cannot import another feature; promoting it to `src/shared` touches the F01 branch. Decided by João (2026-11-28): copy the two strings into the `contracts` feature now. In group 6, after the rebase, F01 provides `src/shared/lib/get-failure-reason.ts`; the page switches to it and the local copy is deleted. Alternative: wait for F01 and share; rejected because it blocks every other task.
6. **Offline behavior.** The query uses `networkMode: "always"`, as F01 does for its requests (F01 design D3), so an offline browser shows the connection error instead of an endless loading state.
7. **Order.** The component renders `data` as received, keyed by `id`; no sort call exists.
8. **Semantics and layout.** A real `<table>` with caption, header cells with `scope`, and a horizontally scrollable wrapper for 390 px. Loading uses `role="status"`, errors use `role="alert"`.
9. **Route before guard.** The first groups add `/contratos` as an unguarded route on this branch. On `develop` nothing is protected yet and the backend refuses unauthenticated calls after F01, so no data leaks. The last group replaces it with the guarded F01 route. Accepted by João (2026-11-28). Alternative: wait for F01 before any work; rejected because it would block the whole card.
10. **Injected client.** The page component receives the `ApiClient` as a prop; the route in `src/app` supplies it. Tests build a real client against MSW and wrap the page in a `QueryClientProvider` without retries.
11. **Test strategy.** Component and route tests render the real feature and simulate the API with MSW only (success with the six seeded contracts, empty list, 500, network error, 200 with a bad shape). Playwright + axe covers the page at desktop and 390 px with the API route mocked. No ADR: the decisions are local and reversible (`openspec/config.yaml`).

## Risks / Trade-offs

- [The F01 rebase conflicts on `router.tsx`, `role-access.ts` or the `/contratos` placeholder] → Keep the route addition to one entry and rebase after F01 is committed; group 6 is written for that.
- [Duplicated failure strings drift from F01] → Same wording, listed for consolidation in the F01 follow-up.
- [Prototype asks whether "30 days" varies per customer (open question to Lucas)] → The web does not depend on it: the threshold comes from the API status code. Only the legend copy would change.
- [Unauthenticated route on this branch before the guard] → Server is the authority; no data is served without a session after F01.

## Open Questions

- Whether the legend should state a generic phrase if the notice threshold becomes configurable. It changes copy only.
- The scenario "Server refuses the role" is reassessed in group 6, once the F01 handling of 401 and 403 is known.
