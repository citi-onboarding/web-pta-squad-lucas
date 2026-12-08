## 1. SDD

- [ ] 1.1 Check the contract against the back end `openapi.json` of S3-05 (`GET /api/v1/triage/runs`: fields, enums, nullability, integer types, `401` and `403` as Problem Details)
- [ ] 1.2 Run `pnpm spec:validate` and record that it passes
- [ ] 1.3 STOP: explain the Red phase in Portuguese and wait for confirmation

## 2. Red — the developer writes the failing tests first

- [ ] 2.1 Write unit tests for the money rule with every example of the spec and of design D5, including `null`
- [ ] 2.2 Write unit tests for the duration, token, count, document type, and result texts
- [ ] 2.3 Write unit tests for the response schema: a valid response, `null` fields, and each refusal of the spec (unknown result, fractional cost, date without offset, refused name of 65 characters, missing field)
- [ ] 2.4 Write unit tests for `getAgentRuns` with MSW: path `api/v1/triage/runs`, no query string, no `Authorization` header
- [ ] 2.5 Write unit tests for the query options: key, no retry, no automatic refresh
- [ ] 2.6 Write render tests for the screen with MSW: indicator (number, zero, no cost, empty), table rows and columns, order received, plain-text names (markup, address, empty name), loading, `500` and retry, `400` without retry, contract failure, `401`, `403`, and table semantics
- [ ] 2.7 Write app tests: `ADMIN` menu order and destination, the entry absent for `SELLER`, `MANAGER`, and `FINANCE`, their no-access page without a request, and no session sent to sign-in without a request
- [ ] 2.8 Write the Playwright test with axe for `/execucoes-do-agente` (stubbed endpoint): runs, empty history, and failure, on a wide and a narrow viewport
- [ ] 2.9 Run the new tests and record that they fail for the expected reason
- [ ] 2.10 STOP: explain the Green phase in Portuguese and wait for confirmation

## 3. Green

- [ ] 3.1 Add the feature `src/features/agent-run-log`: types, api, query, lib, screen, and table
- [ ] 3.2 Add the one-item layout to the shared indicator group without changing the three- and four-item layouts
- [ ] 3.3 Add the route component, the `ADMIN` menu entry, the feature page, and the menu icon in `src/app`
- [ ] 3.4 Run the narrowest tests, then `pnpm test`, until green
- [ ] 3.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation

## 4. Refactor

- [ ] 4.1 Improve structure without changing behavior, keeping every test green
- [ ] 4.2 Run `pnpm test` and `pnpm typecheck`

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, and record the results
- [ ] 5.2 Update the `ADMIN` entries of the `auth` requirement "Role menu and page access" in `s1-04-web-authentication` (or in the main `auth` spec, if it was archived first) to include "Execuções do agente"
- [ ] 5.3 Write `docs/changes/s3-05-web-agent-run-history.md` from `docs/templates/change.md` and record the ADR evaluation (design D10)
- [ ] 5.4 STOP: ask for explicit confirmation immediately before archiving the change
