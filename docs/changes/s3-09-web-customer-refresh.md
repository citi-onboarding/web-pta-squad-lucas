---
change_id: s3-09-web-customer-refresh
date: 2026-12-10
status: in-progress
owners: [Benja]
tags: [customers, erp, refresh, nginx]
related_adrs: []
openspec_change: openspec/changes/s3-09-web-customer-refresh/
---

# Refresh a customer card from the ERP

## Objective

Let a seller, manager or finance user bring one customer's credit and overdue titles up to date from the ERP before deciding on an order (S3-09), and always tell how old the data on the card is. The backend change `S3-09-customer-refresh` adds `POST /api/v1/customers/{id}/refresh` and the `erpRefreshedAt` field of the card.

## Change made

In `src/features/customers`:

- `customerCardSchema` gains `erpRefreshedAt`: required, an ISO date-time with `Z` or a numeric offset, or `null`. A string that `parseAbsolute` cannot read is refused by the schema, so it never fails while the card is drawn. `GET api/v1/customers/{id}` and the refresh answer share this one schema.
- `api/refresh-customer.ts` sends `POST api/v1/customers/{id}/refresh` with no body through the injected `ApiClient`, with a request timeout of 300 000 ms (`REFRESH_TIMEOUT_MS`) instead of the client default of 10 000 ms.
- `queries/customer-refresh-mutation.ts` is the TanStack Query mutation. Its own `onSuccess` cancels a card fetch in flight and replaces the cached card with the answer, so it still runs when the person has left the card and nothing keeps a second copy. `queries/use-customer-refresh.ts` wraps it for the page and keeps a refused session apart from the other failures.
- `lib/refresh-failure.ts` chooses the message from the status only; `lib/format-erp-time.ts` writes `dd/mm/aaaa hh:mm` in the browser's zone.
- `components/erp-refresh-bar.tsx` is a region "Dados do ERP" under the card header: the reading time (or "Horário da leitura do ERP não registrado."), the "Atualizar" button and an always-mounted `role="status"` for the outcome. The button is `aria-disabled`, not `disabled`, while a refresh runs, so it keeps the focus.
- `customer-detail-page.tsx` owns the refresh and treats a refused session (`401` or `403`) as the failure of the card, as the other screens do.

Outside the feature, `nginx.conf.template` gets `location ~ ^/api/v1/customers/[^/]+/refresh$` with `proxy_read_timeout 300s` and the same upstream, resolver and headers as `/api/`; every other `/api/` address keeps the default 60 s.

Existing card fixtures in six unit test files and two Playwright specs received `erpRefreshedAt`, because the field is now required.

## Resulting behavior

- The card shows "Dados do ERP lidos em 10/12/2026 12:30" (browser zone) or "Horário da leitura do ERP não registrado." when the field is `null`. A missing or malformed field fails the card load.
- "Atualizar" sends one request. While it runs the button reads "Atualizando…", is marked unavailable, keeps the focus, and a second activation sends nothing. The current values stay. It waits for up to 5 minutes.
- On `200` the card shows the values and the time of the answer, with no second request.
- On a failure the card stays and a status message appears, with no text from the server:
  - `502` or `503`: "Não foi possível atualizar agora. Mostrando dados de [date-time]", without the date when `erpRefreshedAt` is `null`.
  - `404` (the ERP moved the customer to another seller; the data were saved): "Este cliente não está mais disponível para você".
  - `400`, `500`, any other status including `409`, no answer from the server, an answer outside the contract: "Não foi possível atualizar o cliente."
  - `401` and `403`: the card is removed from the screen and the session is checked again, as for a refused card load.
- A later successful refresh removes the message.
- Through the container, a refresh answered after 75 s reaches the browser; another `/api/` address is cut at 60 s.

## Impact

- **Backend order:** `erpRefreshedAt` is required, so the web must be released after the backend S3-09. A backend without the field makes every card fail validation.
- **Static delivery:** the Nginx template changed (one new location). Any other proxy between the browser and the backend, such as a platform edge, must also allow 5 minutes; this cannot be checked from this repository.
- **Other screens:** unchanged. The search list does not carry `erpRefreshedAt`.
- **Security:** no secret, no new `VITE_*` value. The path stays relative and the identifier is encoded. Server text is never rendered.
- **Known limitation:** after a `404` the stale card stays on screen until it is opened again, which answers `404` and shows "Cliente não encontrado.".

## Validations executed

The user released the pause between TDD phases on 2026-12-10 because of the deadline, so the three phases ran in one session. Evidence by phase (all commands run from the repository root; Vitest runs in `America/Maceio`):

**Red** (new tests only, no production code):

- `pnpm exec vitest run src/features/customers src/app/customer-refresh.test.tsx tests/delivery/nginx-config.test.ts`: 7 test files failed, 2 passed; 45 tests failed, 23 passed (68). Four files failed to import the missing modules (`refresh-customer`, `customer-refresh-mutation`, `format-erp-time`, `refresh-failure`); the schema tests failed on the missing field (`expected undefined to be null`); 20 screen tests failed on `Unable to find role="button" and name "Atualizar"`; the Nginx tests failed with `a refresh location: expected null not to be null`.
- `pnpm exec playwright test e2e/customer-refresh.spec.ts`: the web server did not start, because `pnpm typecheck && vite build` failed on the missing modules (exit code 2).

**Green:**

- Same Vitest command: 10 files, 120 tests passed. Mutation check: with `REFRESH_TIMEOUT_MS` set to 10 000 the test "stays pending for 2 minutes and shows the answer when it arrives" failed; restored to 300 000.
- `pnpm typecheck`: passed. `pnpm lint`: two `no-unused-vars` errors in two new tests, fixed; then clean. `pnpm test`: 156 files, 2429 tests passed.
- `pnpm exec playwright test e2e/customer-refresh.spec.ts e2e/customers.spec.ts e2e/churn-risk.spec.ts`: the first run failed 4 of 36 and the next runs failed some of the refresh spec, all because of selectors in the new test (a filter that did not match the `404` text, then a second `role="status"` of the application frame); the selectors were scoped to the region "Dados do ERP". Final run: 36 passed (axe at 1280 and 390 px, light and dark, at rest and after `503`, `404`, `500`, and while pending; no horizontal scroll; keyboard flow).

**Refactor:** the refresh orchestration moved from the page into `use-customer-refresh.ts`. `pnpm typecheck` and `pnpm lint` clean; `pnpm exec vitest run src/features/customers src/app/customer-refresh.test.tsx src/app/customer-card.test.tsx tests/delivery`: 11 files, 168 tests passed; then the final gates below.

**Final gates:**

- `pnpm exec prettier --check --end-of-line auto .`: all files use Prettier code style (the plain `pnpm format:check` is not used on this Windows checkout, see the notes).
- `pnpm verify`: exit 0 — typecheck, lint, 156 files and 2429 tests passed, `openspec validate --all --strict` 29 of 29 items (including this change), skills check.
- `pnpm test:coverage`: 2429 tests passed; all files 85.02% statements, 92.96% branches; the `src/shared/lib/**` thresholds were met.
- `pnpm build`: passed.
- `pnpm exec openspec validate s3-09-web-customer-refresh --strict`: valid.
- Docker: `docker build` of the image (exit 0) and a container run with `API_UPSTREAM` pointing to a stub backend that answers every request after 75 s. `nginx -T` showed the rendered refresh location with `proxy_read_timeout 300s`. `POST /api/v1/customers/<id>/refresh`: HTTP 200 after 75.03 s. `GET /api/v1/customers/<id>`: cut after 60.06 s (`upstream timed out (110)`); Docker Desktop's `host.docker.internal` has an unreachable IPv6 address, so Nginx then answered `502` instead of `504`. The container, image and stub were removed afterwards.

## Related artifacts

- Proposal: `openspec/changes/s3-09-web-customer-refresh/proposal.md`
- Specification: `openspec/changes/s3-09-web-customer-refresh/specs/customers/spec.md`
- Design: `openspec/changes/s3-09-web-customer-refresh/design.md`
- Tasks: `openspec/changes/s3-09-web-customer-refresh/tasks.md`
- ADR: Not applicable. The decisions are local to the `customers` feature and to one Nginx location, and are reversible (ADR evaluation, design D8).

## Usage

Not applicable. The action is on the customer card at `/clientes/:id`.

## Implementation notes

- **Contract check (task 1.1).** The backend `openapi.json` was read from the working copy of the local backend checkout (branch `S3-09-customer-refresh`, not yet committed or pushed, so it can still change). `POST /api/v1/customers/{id}/refresh` has no body and documents `200`, `400`, `401`, `403`, `404`, `502` and `503`; there is no `409` and no `500`. `erpRefreshedAt` is `string | null` with `format: date-time`, listed as required in the card, and the backend writes it with `toISOString()` (UTC, three fraction digits). Differences from the pasted text: none in names, types or statuses. Two wording differences with no effect on the web: the backend description says the refresh reads "every receivable" of the customer, while the pasted text says the first page of titles; and the `403` description names the roles (seller, manager or finance). The `404` description confirms the case of a customer moved to another seller. Re-check when the backend branch is pushed.
- The spec `customers` exists only inside the unarchived change `s2-02-web-customer-search`, so this change adds requirements (`ADDED`) and task 5.3 reconciles the order at archive time.
- `pnpm format:check` as written in `AGENTS.md` fails on this Windows checkout only because of line endings; `--end-of-line auto` passes.
- Not run: the whole `pnpm test:e2e` suite. Only the three customer-related specs ran (36 tests); the container check was done by hand and is not an automated test.
