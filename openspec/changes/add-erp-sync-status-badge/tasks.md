## 1. SDD

- [x] 1.1 Resolve the open decisions in design.md with the requester and update proposal, spec, and design accordingly
- [x] 1.2 Re-check the status contract against the backend `openapi.json` (field names, nullability, timestamp offset)
- [x] 1.3 Run `pnpm exec openspec validate add-erp-sync-status-badge --strict`

## 2. Red — developer writes the failing tests first

- [x] 2.1 Write unit tests for the status schema: valid payloads, null fields, timestamp without offset rejected
- [x] 2.2 Write unit tests for `getSyncStatus` through an injected `ApiClient` with MSW: path `api/v1/sync/status`, no `Authorization` header, `500` → `ApiError`
- [x] 2.3 Write unit tests for the message rules covering every spec scenario (synced, outage same day, outage earlier day, no run finished, outage without data, unavailable, pending), with `TZ` and `now` pinned
- [x] 2.4 Write unit tests for the query options: key `["erp-sync", "status"]` and 60-second refetch interval
- [x] 2.5 Write render tests (Testing Library + MSW) for the indicator: `role="status"`, message per state, refresh after 60 s with fake timers
- [x] 2.6 Write router tests asserting the indicator appears on `/` and on the not-found route
- [x] 2.7 Write the Playwright + axe test for `/` and the not-found route with `page.route` stubbing the status endpoint
- [x] 2.8 Run the new tests and confirm they fail for the expected reason; record the output

## 3. Green

- [x] 3.1 Add `ApiClientContext` / `useApiClient` in `src/shared/lib/api/api-client-context.ts` and provide one browser client from `src/app/providers.tsx`
- [x] 3.2 Add `src/features/erp-sync` types, api, queries, message rules, and indicator with the minimum code to pass
- [x] 3.3 Add the layout route in `src/app` and nest existing routes under it
- [x] 3.4 Run the narrowest tests, then `pnpm test`, until green

## 4. Refactor

- [x] 4.1 Remove duplication between message rules and formatting, keeping all tests green (reviewed; nothing to change — date formatting is already shared in `lib/format-date-time.ts`, so no code was touched)
- [x] 4.2 Run `pnpm test` after refactoring

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`, skills check), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/add-erp-sync-status-badge.md` from `docs/templates/change.md` with the real validation output
- [x] 5.3 Evaluate an ADR for the injected `ApiClient` composition (D4) following `docs/adr/README.md`
- [ ] 5.4 Ask for explicit confirmation before archiving the change

## 6. Integration with F01 (pull request #11 review, 2026-11-29)

- [x] 6.1 Merge `develop` and update the spec: the badge is shown above the menu on every signed-in page and not on the sign-in screen.
- [x] 6.2 Red: `src/app/erp-sync-pages.test.tsx` badge cases failed on their assertions (status text not found on `/clientes` and `/carga`); the sign-in case was regression coverage.
- [x] 6.3 Green: `LastSyncBadge` receives `apiClient` and `RolePage` renders it; `ApiClientContext` and `use-sync-status` removed. Confirmed by Lucas before Green; `vitest run` -> `250 passed`.
- [x] 6.4 Refactor dispensed by Lucas; ADR 0003 updated to prop injection.
