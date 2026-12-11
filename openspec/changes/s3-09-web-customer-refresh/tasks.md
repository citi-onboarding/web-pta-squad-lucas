## 1. SDD

- [x] 1.1 Check the pasted contract against the backend S3-09 `openapi.json` when its branch is reachable (`erpRefreshedAt` name, type, nullability and example fraction digits; `POST /api/v1/customers/{id}/refresh` with no body and responses `200`, `400`, `401`, `403`, `404`, `502`, `503`; no `409`) and record every difference (2026-12-10: read from the working copy of the local backend checkout, branch `S3-09-customer-refresh`, not yet committed; names and statuses match; the field is serialised with `toISOString()`, so at most 3 fraction digits; differences listed in the change document)
- [x] 1.2 Run `pnpm spec:validate` and record that it passes
- [x] 1.3 STOP: explain the Red phase in Portuguese and wait for confirmation (2026-12-10: the user released the pause between phases because of the deadline)

## 2. Red — the developer writes the failing tests first

- [x] 2.1 Write unit tests for the card schema: `erpRefreshedAt` with `Z`, with a numeric offset, `null`, missing, a date without offset, and a string that is not a date; the same schema used by the refresh answer
- [x] 2.2 Write unit tests for the date-time text (`dd/mm/aaaa hh:mm` in the browser's time zone) and for the refresh failure message of design D5: `502` and `503` with and without a time, `404`, `400`, `500`, `504`, `409`, no answer, an answer outside the contract, and server text that must never appear
- [x] 2.3 Write unit tests for `refreshCustomer` with MSW: `POST` to `api/v1/customers/<id>/refresh`, no body, the id encoded, the 5-minute timeout passed to the client, no `Authorization` header
- [x] 2.4 Write unit tests for the mutation options: the cache entry of the card is replaced with the answer, an in-flight card fetch is cancelled first, no retry, and the update still happens when the observer is gone
- [x] 2.5 Write render tests with MSW for the card: the reading time, the no-time text for `null`, "Atualizar" and "Atualizando…" (aria-disabled, focus kept, no second request on a second activation), a successful refresh replacing credit values and time, a slow answer using fake timers (2 minutes, still pending), and the success after a failure clearing the message
- [x] 2.6 Write render tests with MSW for every failure of the spec: `503`, `502`, `502` with a `null` time, `404`, `400`, `500`, `409`, a connection failure, an answer outside the contract, server text never shown, current values kept in each case, and `401` and `403` hiding the card and checking the session again
- [x] 2.7 Write the Playwright tests for `/clientes/:id` with a stubbed endpoint, in the light and the dark theme: axe with the bar, the pending state and each kind of message at 1280 and 390 px, no horizontal overflow at 390 px, the keyboard flow, and the focus kept on the button while it is unavailable
- [x] 2.8 Write the check for the Nginx template: a static test of `nginx.conf.template` (`tests/delivery/nginx-config.test.ts`) for the refresh location, its 300 s wait, and the unchanged `/api/` location; the behavior is checked once by hand against the built image and a stub backend that answers after 75 seconds (task 5.2)
- [x] 2.9 Run the new tests and record that they fail for the expected reason
- [x] 2.10 STOP: explain the Green phase in Portuguese and wait for confirmation

## 3. Green

- [x] 3.1 Add `erpRefreshedAt` to the card schema and the types (design D1)
- [x] 3.2 Add `api/refresh-customer.ts` with the injected client and the timeout constant (D2)
- [x] 3.3 Add the mutation options with the cache update (D3)
- [x] 3.4 Add the date-time text and the failure message functions (D5, D7), and the texts of the feature
- [x] 3.5 Add the refresh bar, the in-flight rule and the status region, and connect them in the detail page and the card view, including the refusal flow (D4, D6, D7)
- [x] 3.6 Add the Nginx location for the refresh address (D8)
- [x] 3.7 Run the narrowest tests, then `pnpm test`, until green
- [x] 3.8 STOP: explain the Refactor phase in Portuguese and wait for confirmation

## 4. Refactor

- [x] 4.1 Improve structure and readability without changing behavior, keeping every test green
- [x] 4.2 Run `pnpm test` and `pnpm typecheck`

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`, and record the results
- [x] 5.2 Build the Docker image and run the container check of 2.8
- [x] 5.3 Update the card failure requirement or the main spec of `customers` if `s2-02-web-customer-search` was archived first
- [x] 5.4 Write `docs/changes/s3-09-web-customer-refresh.md` from `docs/templates/change.md`, list any difference found in 1.1, and record the ADR evaluation (design D8)
- [ ] 5.5 STOP: ask for explicit confirmation immediately before archiving the change
