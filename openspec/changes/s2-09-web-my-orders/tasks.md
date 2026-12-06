Every phase ends with an explicit stop. Before each stop, explain the next phase in Portuguese and wait for the user's confirmation (AGENTS.md, TDD flow). Record the command and its output for each Red, Green and Refactor step, for the pull request. Unit and screen tests run with `pnpm exec vitest run <files>`; the end-to-end flow with `pnpm exec playwright test e2e/my-orders.spec.ts`.

## 1. SDD — Specification

- [x] 1.1 Read AGENTS.md, `openspec/config.yaml`, the `orders` spec and feature, the router, `role-access.ts`, the failure and date helpers, and the backend change `s2-09-my-orders` with its `openapi.json` paths
- [x] 1.2 Write `proposal.md`, `design.md`, `specs/orders/spec.md` and this task list, and run `pnpm exec openspec validate s2-09-web-my-orders --strict --no-interactive` (valid on 2026-12-05)
- [x] 1.3 Put assumptions W1 to W6 and conflicts K1 to K5 of `design.md` to the user and record the answers (W1 to W6 accepted; K1 to K5 resolved on 2026-12-05, `SEND_ERROR` reads "Erro de envio")
- [x] 1.4 STOP: the developer commits the specification; explain cycle 1 Red in Portuguese and wait for confirmation

## 2. Cycle 1 — Data layer

- [x] 2.1 Red: the developer writes the tests before any production code, in `src/features/orders/__tests__/`:
  - schemas of the list and detail responses (valid bodies, each documented nullable field, an invalid status, UUID, timestamp and missing field)
  - endpoints with MSW: list path and only the defined `customerId`, `status` and `cursor`, the cursor sent unchanged, the detail path encoded
  - query keys that differ by actor, role, filters and order ID
  - status labels (DEC1), history reason texts and an unknown code, date and time in `America/Sao_Paulo` under two browser zones, and the customer options rule (dedupe, name order, kept options, "Cliente selecionado")
  - MSW handlers and fixtures for both routes in the tests' support files
- [x] 2.2 Run the new tests and record that each fails on its assertion or a missing module of the feature, not on a typo or the test setup (`pnpm exec vitest run` on the eight cycle 1 files: 7 files fail to resolve their module, so their 57 cases do not run; the 3 tests of the simulated API pass as guards)
- [x] 2.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [x] 2.4 Green: add the schemas, endpoints, query options, labels, reason texts, date formatter and customer options rule of design D3, D5, D8 and D10; run the cycle 1 tests and the existing `orders` tests and record that they pass (cycle 1 files 60 of 60 with the Red tests unchanged, `src/features/orders` 86 of 86, `pnpm test` 894 of 894, typecheck, lint, 4 architecture tests and prettier on the touched files exit 0)
- [x] 2.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [x] 2.6 Refactor without changing behavior; rerun the cycle 1 and `orders` tests, `pnpm typecheck` and `pnpm lint`, and record that they stay green (status, cents and customer schemas now in `types/order.ts`; cycle 1 60 of 60 with the Red tests unchanged, `src/features/orders` 86 of 86, `pnpm test` 894 of 894, 4 architecture tests, typecheck, lint and prettier on the touched files exit 0)
- [x] 2.7 STOP: explain cycle 2 Red in Portuguese and wait for confirmation

## 3. Cycle 2 — Access and the order list

- [x] 3.1 Red: the developer writes the screen tests through the router with MSW and Testing Library (`src/app/my-orders.test.tsx`), one per scenario of "Order tracking access by role", "Order list content", "Order status labels", "Order list filters in the address", "Customer filter options", "Order list pages", "Order list states" and "Order tracking automatic retries", including no request for `FINANCE` and `ADMIN`, the builder routes, and the single retry request; the retry rule of the detail query, whose screen belongs to cycle 3, is tested at query level in `src/features/orders/__tests__/tracked-order-retry.test.ts`; `role-access.test.tsx` now expects "Meus pedidos" for `MANAGER` at `/pedidos`, and `internal-frame.test.tsx` takes `FINANCE` as its provisional page there
- [x] 3.2 Run the new tests and record that they fail for the expected reasons; record any test that already passes (for example the builder routes) as a guard, not as Red evidence (49 failures, all assertions or element queries: 38 of 42 in `my-orders.test.tsx`, 10 of 20 in `tracked-order-retry.test.ts` and the updated `MANAGER` case of `role-access.test.tsx`; guards: 4 screen tests, 10 retries of transient failures and the updated `internal-frame` case; `vitest run` 907 of 956, typecheck, lint, prettier on the touched files and `openspec validate --strict` exit 0; a temporary probe, removed afterwards, showed that the application client reaches the simulated server and that the fake timers and the offline switch work through the router)
- [x] 3.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [x] 3.4 Green: route and role wiring of design D2, the list, filters in the address (D4), options (D5), pages and states (D6), the failure block (D7) and the retry rule (D12), with the styles of D9; run the cycle 2 tests, the existing router, role access and order tests, and record that they pass (the Red tests unchanged; with a 420 s timeout per piece and no test hanging: cycle 2 files 62 of 62 in 18 s, `src/features/orders` 106 of 106, `src/app` 445 of 445, the rest 405 of 405, 956 in all; typecheck, lint, 4 architecture tests and prettier on the touched files exit 0; no feature imports another and no `VITE_` variable was added)
- [x] 3.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [x] 3.6 Refactor without changing behavior; rerun cycles 1 and 2, the router and order tests, `pnpm typecheck` and `pnpm lint` (filters, row, status chip, filter reading and texts split into their own files; status tones from the existing palette; design D5 text corrected; the Red tests unchanged; cycle 1 60 of 60, cycle 2 62 of 62, router and orders 107 of 107, whole suite 956 of 956 in pieces with no test hanging, typecheck, lint, 4 architecture tests and prettier on the touched files exit 0; a temporary browser spec, removed afterwards, showed one column and no horizontal scroll at 375 px and two columns at 1024 px)
- [x] 3.7 STOP: explain cycle 3 Red in Portuguese and wait for confirmation

## 4. Cycle 3 — Order detail, history and unavailable order

- [x] 4.1 Red: the developer writes the screen tests (`src/app/my-order-detail.test.tsx`) for "Order detail content", "Order status history" and "Order detail states and unavailable order", including the identical `404` for a missing order and another user's order, the malformed ID without a request, the `400` without retry, and a draft opening the detail
- [x] 4.2 Run the new tests and record that they fail for the expected reasons (25 of 27 fail, all on assertions, the refused `400` detail request included, because the route still shows the provisional heading and return link and sends no request; guards: the refusal of `FINANCE` and `ADMIN`; a temporary probe, removed afterwards, showed that the application client reaches the simulated server; no earlier test asserts the provisional content)
- [x] 4.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [x] 4.4 Green: the detail, items table, history and unavailable screen; run cycles 1 to 3 and the order tests and record that they pass (the Red tests unchanged; cycle 1 60 of 60, cycle 2 62 of 62, cycle 3 27 of 27, whole suite 983 of 983 in pieces with no test hanging; typecheck, lint, 4 architecture tests and prettier on the touched files exit 0; no feature imports another and no `VITE_` variable was added. A `404` read again showed the failure block during the request: fixed by deciding on the kept failure, covered by a regression test in `my-order-detail.test.tsx` that fails on its assertion without the fix (1 of 31) and passes with it (31 of 31, file restored byte for byte); a characterization test records that other failures of a re-read keep the order (design D13). The labelled scroll region of the items table, design D9, waits for its cycle 4 test)
- [x] 4.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [x] 4.6 Refactor without changing behavior; rerun cycles 1 to 3, `pnpm typecheck` and `pnpm lint` (summary, items table, history and the return link in their own components; the route uses the feature's access-denied text; the tests unchanged; cycle 1 60 of 60, cycle 2 62 of 62, cycle 3 31 of 31, whole suite 987 of 987 in pieces with no test hanging; typecheck, lint, 4 architecture tests and prettier on the touched files exit 0)
- [ ] 4.7 STOP: explain cycle 4 Red in Portuguese and wait for confirmation

## 5. Cycle 4 — Keyboard, phone width and accessibility check

- [ ] 5.1 Red: the developer writes `e2e/my-orders.spec.ts` with Playwright and axe for "Order tracking accessibility and layout": keyboard order on the list, Enter on a row, filters kept by the back button and a reload, no horizontal scroll at 375 px, the focusable items region, and axe on the list, a list failure, the detail and the unavailable screen. Accepted on cycle 3 Green and due here: the items table still lacks its scroll region (`role="region"`, `tabIndex={0}`, named "Itens do pedido", design D9), so the phone width check must fail first
- [ ] 5.2 Run it and record which checks fail for the expected reasons and which already pass as guards
- [ ] 5.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 5.4 Green: the smallest layout and markup changes that make the flow pass; rerun the flow and every unit and screen test of the feature
- [ ] 5.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 5.6 Refactor without changing behavior; rerun the flow, the feature tests, `pnpm typecheck` and `pnpm lint`
- [ ] 5.7 STOP: explain the Consolidation phase in Portuguese and wait for confirmation

## 6. Consolidation and verification

- [ ] 6.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `spec:validate`, skills check), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, `pnpm test:datetime-timezones` and `pnpm exec openspec validate s2-09-web-my-orders --strict --no-interactive`; record the output
- [ ] 6.2 Check the screens by hand against the backend branch `S2-09-my-orders` (seller and manager, filters, pages, detail, `404`), without printing any credential or `.env` value
- [ ] 6.3 Confirm that no order data, cursor or server text is logged or displayed outside the specified texts, and that the address holds only `customerId` and `status`
- [ ] 6.4 Write `docs/changes/s2-09-web-my-orders.md` from `docs/templates/change.md`, update `docs/changes/README.md`, list the two earlier tests that cycle 2 Red changed (`role-access.test.tsx` expects "Meus pedidos" for `MANAGER` at `/pedidos`; `internal-frame.test.tsx` takes `FINANCE` as its provisional page there), record the ADR as `Not applicable` with the reason in design D11, and list the follow-ups of D5 and D7
- [ ] 6.5 Prepare the pull request with decisions DEC1 to DEC8, assumptions W1 to W6, conflicts K1 to K5, the known limit of the customer menu after a reload (design D5), the tracking lists kept in memory while the page is open (`gcTime: Infinity`, design D5), the two earlier tests changed in cycle 2 Red, the points accepted after cycle 3 Green (the status chip on a light backing inside the dark header; the unavailable sentence as the page heading; only the back link while loading or failing; a re-read failure other than `401`, `403` or `404` keeps the order without notice, design D13), the deliberate replacement in cycle 3 of the provisional `/pedidos/:id` content of cycle 2 (heading and return link without a request) by the real detail, the points accepted after cycle 2 Green (a `400` shows the title without a reason text; the failure block copied from S2-02 reads the status from the error, and moves to `src/shared` after S2-02 is merged, design D7) and the evidence of each cycle
- [ ] 6.6 Ask the user for explicit confirmation before archiving the change
