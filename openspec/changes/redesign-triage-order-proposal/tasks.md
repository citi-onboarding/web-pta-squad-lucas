## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-triage-order-proposal --strict --no-interactive`
- [x] 1.3 Inventory the visual differences between the order and the contract panels and capture the panels before the change (light and dark, 1440 and 390 px), kept outside the repository with the other evidence (2026-12-10: 56 captures in `evidencias-redesign-triage-order-proposal/antes`)

## 2. Red

- [x] 2.1 The developer writes the cases of "Order draft summary" and "Order draft layout" in `order-review-screen.test.tsx`: banner heading and lines, "Cliente a escolher", "Cliente não encontrado", count following a choice, singular count, reading order, absence of "Justificativa", "Pontos de atenção" and the closing line, states without dots, "Item N", long reason
- [x] 2.2 The developer writes the unit cases of the count text and the alert label split in `order-review-labels.test.ts`
- [x] 2.3 Update the existing tests that assert the old structure on purpose (the review heading level, the alerts list name) keeping every behavior assertion
- [x] 2.4 Run the new and updated tests and record the failures (Red evidence: 21 failed, 25 passed, every failure on a missing element or function)

## 3. Green

- [x] 3.1 Extract the shared proposal pieces (document type, notes and steps, banner frame, warnings card frame, section card) without changing the contract output
- [x] 3.2 Build the order panel on them: banner, type, warnings, customer, lines, items, notes, steps, open action
- [x] 3.3 Run the narrow tests, then `pnpm test`, `pnpm typecheck` and `pnpm lint` (Green evidence: narrow 46 of 46; triage and app 1668 of 1668; typecheck and lint exit 0)

## 4. Refactor

- [x] 4.1 Delete `review-styles.ts` and every constant or component left unused; keep "Itens do PDF para incluir" unchanged
- [x] 4.2 Check that no feature imports another and that every motion class is guarded

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` (2026-12-10: results and the failures that predate this change in the change document)
- [x] 5.2 Capture the panels after the change in the same states, compare with the prototype and with the contract before the change
- [x] 5.3 Write `docs/changes/redesign-triage-order-proposal.md` from the template (ADR evaluation)
- [ ] 5.4 Archive with explicit confirmation, after `s3-02-web-triage-order-draft` and `s3-04-web-contract-proposal`
