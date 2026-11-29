## 1. SDD

- [x] 1.1 Confirm `add-erp-sync-status-badge` is implemented (shell, provided `ApiClient`, `erp-sync` feature)
- [x] 1.2 Resolve the open decisions in design.md with the requester and update proposal, spec, and design accordingly
- [x] 1.3 Re-check the runs contract against the backend `openapi.json` (enums, nullability, timestamp offset, `401` body)
- [x] 1.4 If `add-erp-sync-status-badge` is already archived, drop the `## Purpose` section from this delta (not archived yet — Purpose kept; revisit at archive time)
- [x] 1.5 Run `pnpm exec openspec validate add-erp-sync-runs-admin --strict`

## 2. Red — developer writes the failing tests first

- [x] 2.1 Write unit tests for the runs schema: valid rows, null `result` / `finishedAt`, unknown enum rejected, timestamp without offset rejected
- [x] 2.2 Write unit tests for `getSyncRuns` with MSW through a client built with `getAuthHeaders`: path `api/v1/sync/runs`, `Authorization: Bearer <token>`, no `limit` parameter
- [x] 2.3 Write unit tests for the `kind` / `result` label maps, including that the `RATE_LIMITED` label contains no duration
- [x] 2.4 Write render tests for the screen: token field without request, table columns and rows, empty list, `401` clears token and shows message, `500` + `Tentar novamente`, contract error
- [x] 2.4a Write tests for the refresh requirement: `sync-runs-query.test.ts` (10 s interval only while a run has `result` `null`) and `sync-runs-page.test.tsx` (the list refreshes, then stops once the run has finished)
- [x] 2.5 Write tests that the token is not written to `localStorage`, `sessionStorage`, `document.cookie`, or the URL, and is not sent to `api/v1/sync/status`
- [x] 2.6 Write the Playwright + axe test for `/sincronizacao` (stubbed endpoint), including reload asking for the token again
- [x] 2.7 Run the new tests and confirm they fail for the expected reason; record the output

## 3. Green

- [x] 3.1 Add the in-memory token page state and the admin `ApiClient` composition in `src/app`
- [x] 3.2 Add runs types, api, queries, label maps, and the screen in `src/features/erp-sync`
- [x] 3.3 Add the `/sincronizacao` route under the shell
- [x] 3.4 Run the narrowest tests, then `pnpm test`, until green

## 4. Refactor

- [x] 4.1 Share date formatting with the status indicator inside the feature, keeping tests green (reviewed; nothing to change — date formatting is already shared in `lib/format-date-time.ts`, so no code was touched)
- [x] 4.2 Run `pnpm test` after refactoring

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`, skills check), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/add-erp-sync-runs-admin.md` from `docs/templates/change.md` with the real validation output
- [x] 5.3 Write the ADR for the provisional in-memory admin token (security invariant) from `docs/templates/adr.md` and update the ADR index
- [ ] 5.4 Ask for explicit confirmation before archiving the change
